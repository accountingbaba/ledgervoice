// GET    /api/admin/sources — instance-wide topic catalogue + curated source defaults (PRD
//         §8.4, §8.11) — admin-only management, distinct from a user's own per-user sources
//         (functions/api/topics/sources.js).
// POST   /api/admin/sources — create a topic or curated source: { kind: 'topic', key, label,
//         exclusivity } or { kind: 'source', topic_key, domain, label }
// PATCH  /api/admin/sources — update: { kind: 'topic', key, label, exclusivity } or
//         { kind: 'source', id, domain, label }
// DELETE /api/admin/sources — remove: { kind: 'topic', key } or { kind: 'source', id }

import { getSessionUser, requireAdmin } from '../../lib/session.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAdmin(user);
  if (authErr) return authErr;

  const [topics, curatedSources] = await Promise.all([
    env.DB.prepare('SELECT key, label, exclusivity FROM topics ORDER BY label').all(),
    env.DB.prepare('SELECT id, topic_key, domain, label FROM curated_sources ORDER BY topic_key').all(),
  ]);

  return json({ topics: topics.results, curated_sources: curatedSources.results });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAdmin(user);
  if (authErr) return authErr;

  const body = await readJson(request);
  if (!body) return json({ error: 'Invalid JSON' }, 400);

  if (body.kind === 'topic') {
    if (!body.key || !body.label) return json({ error: 'key and label are required' }, 400);
    await env.DB.prepare(
      'INSERT INTO topics (key, label, exclusivity) VALUES (?, ?, ?)'
    ).bind(body.key, body.label, body.exclusivity || 'non_exclusive').run();
    return json({ success: true });
  }

  if (body.kind === 'source') {
    if (!body.topic_key || !body.domain) return json({ error: 'topic_key and domain are required' }, 400);
    const topic = await env.DB.prepare('SELECT key FROM topics WHERE key = ?').bind(body.topic_key).first();
    if (!topic) return json({ error: `Unknown topic: ${body.topic_key}` }, 400);
    const id = crypto.randomUUID();
    await env.DB.prepare(
      'INSERT INTO curated_sources (id, topic_key, domain, label) VALUES (?, ?, ?, ?)'
    ).bind(id, body.topic_key, body.domain, body.label || null).run();
    return json({ success: true, id });
  }

  return json({ error: "kind must be 'topic' or 'source'" }, 400);
}

export async function onRequestPatch(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAdmin(user);
  if (authErr) return authErr;

  const body = await readJson(request);
  if (!body) return json({ error: 'Invalid JSON' }, 400);

  if (body.kind === 'topic') {
    if (!body.key) return json({ error: 'key is required' }, 400);
    const result = await env.DB.prepare(
      'UPDATE topics SET label = COALESCE(?, label), exclusivity = COALESCE(?, exclusivity) WHERE key = ?'
    ).bind(body.label ?? null, body.exclusivity ?? null, body.key).run();
    if (result.meta.changes === 0) return json({ error: 'Topic not found' }, 404);
    return json({ success: true });
  }

  if (body.kind === 'source') {
    if (!body.id) return json({ error: 'id is required' }, 400);
    const result = await env.DB.prepare(
      'UPDATE curated_sources SET domain = COALESCE(?, domain), label = COALESCE(?, label) WHERE id = ?'
    ).bind(body.domain ?? null, body.label ?? null, body.id).run();
    if (result.meta.changes === 0) return json({ error: 'Source not found' }, 404);
    return json({ success: true });
  }

  return json({ error: "kind must be 'topic' or 'source'" }, 400);
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAdmin(user);
  if (authErr) return authErr;

  const body = await readJson(request);
  if (!body) return json({ error: 'Invalid JSON' }, 400);

  if (body.kind === 'topic') {
    if (!body.key) return json({ error: 'key is required' }, 400);
    // Deleting a topic still in use would silently orphan other users' data (their enabled
    // user_sources, or curated defaults) — block it rather than leave dangling references,
    // since D1/SQLite here isn't configured to enforce the topics(key) foreign keys itself.
    const inUse = await env.DB.prepare(
      'SELECT 1 FROM user_sources WHERE topic_key = ? UNION SELECT 1 FROM curated_sources WHERE topic_key = ?'
    ).bind(body.key, body.key).first();
    if (inUse) return json({ error: 'Topic is still in use by curated or user sources' }, 400);
    const result = await env.DB.prepare('DELETE FROM topics WHERE key = ?').bind(body.key).run();
    if (result.meta.changes === 0) return json({ error: 'Topic not found' }, 404);
    return json({ success: true });
  }

  if (body.kind === 'source') {
    if (!body.id) return json({ error: 'id is required' }, 400);
    const result = await env.DB.prepare('DELETE FROM curated_sources WHERE id = ?').bind(body.id).run();
    if (result.meta.changes === 0) return json({ error: 'Source not found' }, 404);
    return json({ success: true });
  }

  return json({ error: "kind must be 'topic' or 'source'" }, 400);
}

async function readJson(request) {
  try {
    return await request.json();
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
