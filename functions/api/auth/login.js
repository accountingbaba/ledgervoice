// POST /api/auth/login

import { verifyPassword } from '../../lib/crypto.js';
import { createSession, buildSessionCookie } from '../../lib/session.js';
import { checkRateLimit, clientIp, rateLimitedResponse } from '../../lib/rateLimit.js';

export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  const email = (body.email || '').trim().toLowerCase();
  const password = body.password || '';

  // Rate limit both by IP (distributed brute force) and by email (targeted brute force
  // against one account) — PRD §8.1.
  const ipCheck = await checkRateLimit(env, `login-ip:${clientIp(request)}`, { maxAttempts: 20, windowSeconds: 900 });
  if (!ipCheck.allowed) return rateLimitedResponse();
  if (email) {
    const emailCheck = await checkRateLimit(env, `login-email:${email}`, { maxAttempts: 8, windowSeconds: 900 });
    if (!emailCheck.allowed) return rateLimitedResponse();
  }

  const user = await env.DB.prepare(
    'SELECT id, email, password_hash, password_salt, role, active FROM users WHERE email = ?'
  ).bind(email).first();

  // Deliberately generic error for both "no such user" and "wrong password" — don't leak
  // which one it was.
  const invalid = () => json({ error: 'Invalid email or password' }, 401);

  if (!user || !user.active) return invalid();

  const valid = await verifyPassword(password, user.password_hash, user.password_salt);
  if (!valid) return invalid();

  const { token } = await createSession(env, user.id);

  return json(
    { user: { id: user.id, email: user.email, role: user.role } },
    200,
    { 'Set-Cookie': buildSessionCookie(token) }
  );
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...extraHeaders },
  });
}
