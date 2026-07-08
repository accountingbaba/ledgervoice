// GET   /api/admin/users — list all users on this instance (PRD §7.5, §8.11) — admin-only.
// PATCH /api/admin/users — deactivate/reactivate a user: { id, active }. No delete — a user's
//        drafts/history stay attributable, so this is a soft toggle only.

import { getSessionUser, requireAdmin, deleteAllSessionsForUser } from '../../lib/session.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAdmin(user);
  if (authErr) return authErr;

  const rows = await env.DB.prepare(
    'SELECT id, email, role, active, created_at FROM users ORDER BY created_at ASC'
  ).all();

  return json({ users: rows.results });
}

export async function onRequestPatch(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAdmin(user);
  if (authErr) return authErr;

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  if (!body.id || body.active === undefined) {
    return json({ error: 'id and active are required' }, 400);
  }
  if (body.id === user.id && !body.active) {
    return json({ error: 'You cannot deactivate your own account' }, 400);
  }

  const result = await env.DB.prepare('UPDATE users SET active = ? WHERE id = ?')
    .bind(body.active ? 1 : 0, body.id).run();
  if (result.meta.changes === 0) return json({ error: 'User not found' }, 404);

  // A deactivated user's existing sessions must stop working immediately, not just block new
  // logins — getSessionUser (session.js:57) already checks `active`, but revoking the session
  // rows too means a re-login attempt fails at the earliest possible point.
  if (!body.active) await deleteAllSessionsForUser(env, body.id);

  return json({ success: true });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
