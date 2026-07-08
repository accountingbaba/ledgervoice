// GET   /api/content — list this user's surfaced content items (PRD §7.2, §7.6 dashboard)
//       optional query params: ?status=new|drafted|dismissed  &type=news|concept|deadline
// PATCH /api/content — dismiss an item: { id, status: 'dismissed' }

import { getSessionUser, requireAuth } from '../../lib/session.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  const url = new URL(request.url);
  const status = url.searchParams.get('status');
  const type = url.searchParams.get('type');

  const clauses = ['user_id = ?'];
  const bindings = [user.id];
  if (status) {
    clauses.push('status = ?');
    bindings.push(status);
  }
  if (type) {
    clauses.push('type = ?');
    bindings.push(type);
  }

  const rows = await env.DB.prepare(
    `SELECT * FROM content_items WHERE ${clauses.join(' AND ')} ORDER BY surfaced_at DESC LIMIT 100`
  ).bind(...bindings).all();

  return json({ content_items: rows.results });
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

  if (!body.id || !['dismissed', 'new'].includes(body.status)) {
    return json({ error: 'id and a valid status (dismissed|new) are required' }, 400);
  }

  const result = await env.DB.prepare(
    'UPDATE content_items SET status = ? WHERE id = ? AND user_id = ?'
  ).bind(body.status, body.id, user.id).run();

  if (result.meta.changes === 0) return json({ error: 'Content item not found' }, 404);
  return json({ success: true });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
