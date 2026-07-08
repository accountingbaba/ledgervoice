// POST /api/topics/enable — PRD §8.4: copies the curated default sources for a topic into
// the current user's own user_sources (idempotent — safe to call again for a topic already
// added). This is what "toggling a topic on" in Settings actually does under the hood.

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

  const topicKey = body.topic_key;
  if (!topicKey) return json({ error: 'topic_key is required' }, 400);

  const topic = await env.DB.prepare('SELECT key FROM topics WHERE key = ?').bind(topicKey).first();
  if (!topic) return json({ error: `Unknown topic: ${topicKey}` }, 400);

  const curated = await env.DB.prepare(
    'SELECT domain FROM curated_sources WHERE topic_key = ?'
  ).bind(topicKey).all();

  // INSERT OR IGNORE per-row rather than a single bulk statement, since user_sources has no
  // unique constraint to dedupe against (a user could otherwise re-add the same domain
  // twice) — check-then-insert per curated domain avoids that without needing a schema
  // change just for this.
  for (const row of curated.results) {
    const existing = await env.DB.prepare(
      'SELECT id FROM user_sources WHERE user_id = ? AND topic_key = ? AND url = ?'
    ).bind(user.id, topicKey, row.domain).first();
    if (!existing) {
      await env.DB.prepare(
        'INSERT INTO user_sources (id, user_id, topic_key, url, is_custom, enabled) VALUES (?, ?, ?, ?, 0, 1)'
      ).bind(crypto.randomUUID(), user.id, topicKey, row.domain).run();
    }
  }

  const userSources = await env.DB.prepare(
    'SELECT id, topic_key, url, is_custom, enabled FROM user_sources WHERE user_id = ? AND topic_key = ?'
  ).bind(user.id, topicKey).all();

  return json({ success: true, sources: userSources.results });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
