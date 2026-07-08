// POST   /api/topics/sources — add a custom source: { topic_key, url } — PRD §8.4
// PATCH  /api/topics/sources — toggle a source on/off: { id, enabled }
// DELETE /api/topics/sources — remove a source: { id }

import { getSessionUser, requireAuth } from '../../lib/session.js';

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

  const topicKey = body.topic_key || null;
  const domain = normalizeDomain(body.url || '');
  if (!domain) return json({ error: 'A valid source URL/domain is required' }, 400);

  if (topicKey) {
    const topic = await env.DB.prepare('SELECT key FROM topics WHERE key = ?').bind(topicKey).first();
    if (!topic) return json({ error: `Unknown topic: ${topicKey}` }, 400);
  }

  const id = crypto.randomUUID();
  await env.DB.prepare(
    'INSERT INTO user_sources (id, user_id, topic_key, url, is_custom, enabled) VALUES (?, ?, ?, ?, 1, 1)'
  ).bind(id, user.id, topicKey, domain).run();

  return json({ success: true, id, topic_key: topicKey, url: domain });
}

export async function onRequestPatch(context) {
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

  if (!body.id || body.enabled === undefined) {
    return json({ error: 'id and enabled are required' }, 400);
  }

  const result = await env.DB.prepare(
    'UPDATE user_sources SET enabled = ? WHERE id = ? AND user_id = ?'
  ).bind(body.enabled ? 1 : 0, body.id, user.id).run();

  if (result.meta.changes === 0) return json({ error: 'Source not found' }, 404);
  return json({ success: true });
}

export async function onRequestDelete(context) {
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

  if (!body.id) return json({ error: 'id is required' }, 400);

  const result = await env.DB.prepare(
    'DELETE FROM user_sources WHERE id = ? AND user_id = ?'
  ).bind(body.id, user.id).run();

  if (result.meta.changes === 0) return json({ error: 'Source not found' }, 404);
  return json({ success: true });
}

// Normalizes a user-entered URL/domain to a bare hostname, consistent with how
// curated_sources stores entries (e.g. "taxguru.in") — this also doubles as the
// `include_domains` filter format for the search API call (PRD §8.4).
function normalizeDomain(input) {
  let value = input.trim();
  if (!value) return null;
  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
  try {
    return new URL(value).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
