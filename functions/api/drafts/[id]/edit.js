// POST /api/drafts/:id/edit — natural-language edit (PRD §7.4: "User can edit via
// natural-language instruction... like the reference tool's /api/edit"). body: { instruction }

import { getSessionUser, requireAuth } from '../../../lib/session.js';
import { checkRateLimit, rateLimitedResponse } from '../../../lib/rateLimit.js';
import { generateText, LlmNotConfiguredError } from '../../../lib/llm.js';
import { getPrompt, voiceProfileBlock } from '../../../lib/prompts.js';
import { runAllChecks, deserializeDraft } from '../../../lib/generate.js';

const MAX_EDITS = 30;
const WINDOW_SECONDS = 60 * 60;

export async function onRequestPost(context) {
  const { request, env, params } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }
  if (!body.instruction || typeof body.instruction !== 'string') {
    return json({ error: 'instruction is required' }, 400);
  }

  const draft = await env.DB.prepare('SELECT * FROM drafts WHERE id = ? AND user_id = ?')
    .bind(params.id, user.id).first();
  if (!draft) return json({ error: 'Draft not found' }, 404);
  if (draft.status === 'approved') {
    return json({ error: 'Approved drafts are locked — this one is already in the ready-to-publish list.' }, 400);
  }

  const { allowed } = await checkRateLimit(env, `draft_edit:${user.id}`, {
    maxAttempts: MAX_EDITS,
    windowSeconds: WINDOW_SECONDS,
  });
  if (!allowed) return rateLimitedResponse();

  const profile = await env.DB.prepare('SELECT * FROM voice_profiles WHERE user_id = ?').bind(user.id).first();
  const basePrompt = await getPrompt(env, user.id, 'prompt_edit');
  const system = `${basePrompt}\n\n${voiceProfileBlock(profile)}`;
  const prompt = `Current post:\n${draft.base_post}\n\nEdit instruction: ${body.instruction}\n\nReturn only the revised post text.`;

  let revised;
  try {
    const result = await generateText(env, user.id, { system, prompt });
    revised = result.text.trim();
  } catch (err) {
    if (err instanceof LlmNotConfiguredError) return json({ error: err.message }, 400);
    return json({ error: `Edit failed: ${err.message}` }, 502);
  }

  let topicLabel = null;
  const contentItem = await env.DB.prepare('SELECT topic_key FROM content_items WHERE id = ?')
    .bind(draft.content_item_id).first();
  if (contentItem?.topic_key) {
    const topic = await env.DB.prepare('SELECT label FROM topics WHERE key = ?').bind(contentItem.topic_key).first();
    topicLabel = topic?.label || null;
  }

  const checks = await runAllChecks(env, user.id, revised, { topicLabel, profile });

  await env.DB.prepare(
    `UPDATE drafts SET
       base_post = ?, seo_score = ?, aeo_score = ?, plagiarism_flag = ?, icai_flag = ?,
       icai_notes = ?, persona_panel = ?, status = 'reviewed'
     WHERE id = ?`
  ).bind(
    revised, checks.seo_score, checks.aeo_score, checks.plagiarism_flag, checks.icai_flag,
    JSON.stringify(checks.icai_notes), JSON.stringify(checks.persona_panel), draft.id
  ).run();

  const updated = await env.DB.prepare('SELECT * FROM drafts WHERE id = ?').bind(draft.id).first();
  return json({ draft: deserializeDraft(updated) });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
