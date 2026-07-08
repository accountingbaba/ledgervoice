// POST   /api/profile/logo — upload the user's own logo (PRD §8.2, §8.9)
// GET    /api/profile/logo — stream back the current user's uploaded logo
// DELETE /api/profile/logo — remove it
//
// Stored in Cloudflare R2, not D1 — D1 (SQLite) isn't designed for large BLOBs (PRD §8.3).

import { getSessionUser, requireAuth } from '../../lib/session.js';

const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp']);
const MAX_BYTES = 2 * 1024 * 1024; // 2MB

export async function onRequestPost(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ error: 'Expected multipart/form-data with a "logo" file field' }, 400);
  }

  const file = form.get('logo');
  if (!file || typeof file === 'string') return json({ error: 'No logo file provided' }, 400);
  if (!ALLOWED_TYPES.has(file.type)) {
    return json({ error: 'Logo must be PNG, JPEG, WebP, or SVG' }, 400);
  }
  if (file.size > MAX_BYTES) {
    return json({ error: 'Logo must be under 2MB' }, 400);
  }

  const r2Key = `logos/${user.id}`;
  await env.R2_ASSETS.put(r2Key, await file.arrayBuffer(), {
    httpMetadata: { contentType: file.type },
  });

  await env.DB.prepare(
    "UPDATE voice_profiles SET logo_r2_key = ?, logo_choice = 'own', updated_at = datetime('now') WHERE user_id = ?"
  ).bind(r2Key, user.id).run();

  return json({ success: true, logo_r2_key: r2Key });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  const profile = await env.DB.prepare('SELECT logo_r2_key FROM voice_profiles WHERE user_id = ?').bind(user.id).first();
  if (!profile?.logo_r2_key) return json({ error: 'No logo uploaded' }, 404);

  const object = await env.R2_ASSETS.get(profile.logo_r2_key);
  if (!object) return json({ error: 'Logo file missing from storage' }, 404);

  return new Response(object.body, {
    headers: { 'Content-Type': object.httpMetadata?.contentType || 'application/octet-stream' },
  });
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  const profile = await env.DB.prepare('SELECT logo_r2_key FROM voice_profiles WHERE user_id = ?').bind(user.id).first();
  if (profile?.logo_r2_key) await env.R2_ASSETS.delete(profile.logo_r2_key);

  await env.DB.prepare(
    "UPDATE voice_profiles SET logo_r2_key = NULL, logo_choice = 'none', updated_at = datetime('now') WHERE user_id = ?"
  ).bind(user.id).run();

  return json({ success: true });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
