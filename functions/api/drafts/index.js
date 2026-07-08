// GET  /api/drafts — list this user's drafts (PRD §7.6 History screen), optional
//      ?status=draft|reviewed|approved  &content_type=news|concept|deadline
// POST /api/drafts — generate a base post from a content item + run all checks (§7.4, §8.6)
//      body: { content_item_id }

import { getSessionUser, requireAuth } from '../../lib/session.js';
import { checkRateLimit, rateLimitedResponse } from '../../lib/rateLimit.js';
import { generateText, LlmNotConfiguredError } from '../../lib/llm.js';
import { buildGenerationSystemPrompt } from '../../lib/prompts.js';
import { contentItemPrompt, runAllChecks, deserializeDraft } from '../../lib/generate.js';

const MAX_GENERATIONS = 30;
const WINDOW_SECONDS = 60 * 60; // 30 generations per hour per user — abuse protection (PRD §9)

export async function onRequestGet(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  const url = new URL(request.url);
  const status = url.searchParams.get('status');
  const contentType = url.searchParams.get('content_type');

  const clauses = ['user_id = ?'];
  const bindings = [user.id];
  if (status) {
    clauses.push('status = ?');
    bindings.push(status);
  }
  if (contentType) {
    clauses.push('content_type = ?');
    bindings.push(contentType);
  }

  const rows = await env.DB.prepare(
    `SELECT * FROM drafts WHERE ${clauses.join(' AND ')} ORDER BY created_at DESC LIMIT 100`
  ).bind(...bindings).all();

  return json({ drafts: rows.results.map(deserializeDraft) });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }
  if (!body.content_item_id) return json({ error: 'content_item_id is required' }, 400);

  const { allowed } = await checkRateLimit(env, `draft_generate:${user.id}`, {
    maxAttempts: MAX_GENERATIONS,
    windowSeconds: WINDOW_SECONDS,
  });
  if (!allowed) return rateLimitedResponse();

  const contentItem = await env.DB.prepare(
    'SELECT * FROM content_items WHERE id = ? AND user_id = ?'
  ).bind(body.content_item_id, user.id).first();
  if (!contentItem) return json({ error: 'Content item not found' }, 404);

  const profile = await env.DB.prepare('SELECT * FROM voice_profiles WHERE user_id = ?').bind(user.id).first();

  let topicLabel = null;
  if (contentItem.topic_key) {
    const topic = await env.DB.prepare('SELECT label FROM topics WHERE key = ?').bind(contentItem.topic_key).first();
    topicLabel = topic?.label || null;
  }

  const system = await buildGenerationSystemPrompt(env, user.id, contentItem.type, profile);
  let basePost;
  try {
    const result = await generateText(env, user.id, { system, prompt: contentItemPrompt(contentItem) });
    basePost = result.text.trim();
  } catch (err) {
    if (err instanceof LlmNotConfiguredError) return json({ error: err.message }, 400);
    return json({ error: `Generation failed: ${err.message}` }, 502);
  }

  const checks = await runAllChecks(env, user.id, basePost, { topicLabel, profile });

  const id = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO drafts (
       id, user_id, content_item_id, content_type, base_post,
       seo_score, aeo_score, plagiarism_flag, icai_flag, icai_notes, persona_panel, status
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')`
  ).bind(
    id, user.id, contentItem.id, contentItem.type, basePost,
    checks.seo_score, checks.aeo_score, checks.plagiarism_flag, checks.icai_flag,
    JSON.stringify(checks.icai_notes), JSON.stringify(checks.persona_panel)
  ).run();

  await env.DB.prepare("UPDATE content_items SET status = 'drafted' WHERE id = ?").bind(contentItem.id).run();

  const draft = await env.DB.prepare('SELECT * FROM drafts WHERE id = ?').bind(id).first();
  return json({ draft: deserializeDraft(draft) });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
