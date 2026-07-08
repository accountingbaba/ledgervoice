// POST /api/drafts/:id/image — generate a ready-to-use image with the headline composited
//      in, plus the user's logo (own upload or ICAI official, per their voice profile
//      logo_choice) — PRD §8.9.
// GET  /api/drafts/:id/image — stream the generated image back
//
// Note on scope: PRD §8.9 also describes a 5-option scored headline picker reused from the
// reference tool's /api/headline. Without a frontend to present that choice yet (this is a
// backend-only pass — see task tracking), this uses the draft's own opening sentence as the
// headline instead of generating+scoring alternatives. Swapping in the multi-option picker
// later is additive, not a breaking change to this endpoint's contract.

import { getSessionUser, requireAuth } from '../../../lib/session.js';
import { checkRateLimit, rateLimitedResponse } from '../../../lib/rateLimit.js';
import { generateBaseImage, compositeOwnLogo, compositeIcaiLogo, ImageNotConfiguredError } from '../../../lib/image.js';

const MAX_IMAGE_GENERATIONS = 15;
const WINDOW_SECONDS = 60 * 60;

export async function onRequestPost(context) {
  const { request, env, params } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  const draft = await env.DB.prepare('SELECT * FROM drafts WHERE id = ? AND user_id = ?')
    .bind(params.id, user.id).first();
  if (!draft) return json({ error: 'Draft not found' }, 404);
  if (!draft.base_post) return json({ error: 'Draft has no post yet' }, 400);

  const { allowed } = await checkRateLimit(env, `draft_image:${user.id}`, {
    maxAttempts: MAX_IMAGE_GENERATIONS,
    windowSeconds: WINDOW_SECONDS,
  });
  if (!allowed) return rateLimitedResponse();

  const profile = await env.DB.prepare('SELECT * FROM voice_profiles WHERE user_id = ?').bind(user.id).first();

  const headline = firstSentence(draft.base_post);
  const prompt =
    `Create a professional social-media graphic for a Chartered Accountant's LinkedIn post. ` +
    `Style: a dark charcoal-to-warm-grey gradient background, clean modern sans-serif typography. ` +
    `Render this headline text prominently on the image: "${headline}". ` +
    `No logos, watermarks, or extra text beyond the headline.`;

  let baseBytes;
  try {
    baseBytes = await generateBaseImage(env, user.id, prompt);
  } catch (err) {
    if (err instanceof ImageNotConfiguredError) return json({ error: err.message }, 400);
    return json({ error: `Image generation failed: ${err.message}` }, 502);
  }

  let finalBytes;
  try {
    finalBytes = await compositeLogoIfAny(context, env, user, profile, baseBytes);
  } catch (err) {
    return json({ error: `Logo compositing failed: ${err.message}` }, 502);
  }

  const r2Key = `drafts/${draft.id}/image.jpg`;
  await env.R2_ASSETS.put(r2Key, finalBytes, { httpMetadata: { contentType: 'image/jpeg' } });
  await env.DB.prepare('UPDATE drafts SET image_r2_key = ? WHERE id = ?').bind(r2Key, draft.id).run();

  return json({ success: true, image_r2_key: r2Key });
}

export async function onRequestGet(context) {
  const { request, env, params } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  const draft = await env.DB.prepare('SELECT image_r2_key FROM drafts WHERE id = ? AND user_id = ?')
    .bind(params.id, user.id).first();
  if (!draft?.image_r2_key) return json({ error: 'No image generated yet' }, 404);

  const object = await env.R2_ASSETS.get(draft.image_r2_key);
  if (!object) return json({ error: 'Image file missing from storage' }, 404);

  return new Response(object.body, {
    headers: { 'Content-Type': object.httpMetadata?.contentType || 'image/jpeg' },
  });
}

// Selects the compositing treatment based on the user's voice-profile logo choice (§8.2,
// §8.9). 'icai_official' is re-checked against cop_self_certified server-side — the same
// gate profile/index.js enforces when the choice is saved, checked again here since the
// profile could in principle have been edited between save and generation.
async function compositeLogoIfAny(context, env, user, profile, baseBytes) {
  if (!profile || profile.logo_choice === 'none') return baseBytes;

  if (profile.logo_choice === 'own') {
    if (!profile.logo_r2_key) return baseBytes;
    const logoObject = await env.R2_ASSETS.get(profile.logo_r2_key);
    if (!logoObject) return baseBytes;
    const logoBytes = new Uint8Array(await logoObject.arrayBuffer());
    return compositeOwnLogo(baseBytes, logoBytes);
  }

  if (profile.logo_choice === 'icai_official' && profile.cop_self_certified) {
    const assetUrl = new URL('/assets/icai-ca-india-logo.png', context.request.url);
    const assetRes = await env.ASSETS.fetch(assetUrl);
    if (!assetRes.ok) return baseBytes;
    const logoBytes = new Uint8Array(await assetRes.arrayBuffer());
    return compositeIcaiLogo(baseBytes, logoBytes);
  }

  return baseBytes;
}

function firstSentence(text) {
  const match = text.trim().match(/^.+?[.!?](\s|$)/);
  return (match ? match[0] : text.slice(0, 120)).trim();
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
