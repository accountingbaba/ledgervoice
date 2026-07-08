// POST /api/auth/signup — PRD §8.1: fully open signup, first user on the instance becomes admin.

import { hashPassword } from '../../lib/crypto.js';
import { createSession, buildSessionCookie } from '../../lib/session.js';
import { checkRateLimit, clientIp, rateLimitedResponse } from '../../lib/rateLimit.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function onRequestPost(context) {
  const { request, env } = context;

  const { allowed } = await checkRateLimit(env, `signup:${clientIp(request)}`, {
    maxAttempts: 10,
    windowSeconds: 3600,
  });
  if (!allowed) return rateLimitedResponse();

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  const email = (body.email || '').trim().toLowerCase();
  const password = body.password || '';

  if (!EMAIL_RE.test(email)) return json({ error: 'A valid email is required' }, 400);
  if (password.length < 8) return json({ error: 'Password must be at least 8 characters' }, 400);

  const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (existing) return json({ error: 'An account with this email already exists' }, 409);

  const { count } = await env.DB.prepare('SELECT COUNT(*) as count FROM users').first();
  const role = count === 0 ? 'admin' : 'member';

  const { hash, salt } = await hashPassword(password);
  const userId = crypto.randomUUID();

  await env.DB.batch([
    env.DB.prepare(
      'INSERT INTO users (id, email, password_hash, password_salt, role) VALUES (?, ?, ?, ?, ?)'
    ).bind(userId, email, hash, salt, role),
    env.DB.prepare('INSERT INTO voice_profiles (user_id) VALUES (?)').bind(userId),
  ]);

  const { token, expiresAt } = await createSession(env, userId);

  return json(
    { user: { id: userId, email, role } },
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
