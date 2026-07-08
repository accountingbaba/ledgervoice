// POST /api/auth/reset-password — completes the flow started by request-reset.js.
// On success, invalidates every existing session for the user (force re-login everywhere).

import { hashPassword } from '../../lib/crypto.js';
import { deleteAllSessionsForUser } from '../../lib/session.js';

export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  const token = body.token || '';
  const newPassword = body.new_password || '';
  if (!token) return json({ error: 'token is required' }, 400);
  if (newPassword.length < 8) return json({ error: 'Password must be at least 8 characters' }, 400);

  const resetRow = await env.DB.prepare(
    `SELECT id, user_id FROM password_reset_tokens
     WHERE id = ? AND used = 0 AND expires_at > datetime('now')`
  ).bind(token).first();

  if (!resetRow) return json({ error: 'This reset link is invalid or has expired' }, 400);

  const { hash, salt } = await hashPassword(newPassword);

  await env.DB.batch([
    env.DB.prepare('UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?')
      .bind(hash, salt, resetRow.user_id),
    env.DB.prepare('UPDATE password_reset_tokens SET used = 1 WHERE id = ?').bind(resetRow.id),
  ]);

  await deleteAllSessionsForUser(env, resetRow.user_id);

  return json({ success: true });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
