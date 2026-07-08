// POST /api/auth/request-reset — PRD §8.1: password reset via emailed link.
//
// Always returns the same generic response regardless of whether the email matched an
// account — standard practice to avoid leaking which emails are registered.

import { generateOpaqueToken } from '../../lib/crypto.js';
import { sendEmail } from '../../lib/email.js';
import { checkRateLimit, clientIp, rateLimitedResponse } from '../../lib/rateLimit.js';

const RESET_TTL_SECONDS = 60 * 60; // 1 hour
const GENERIC_MESSAGE = 'If that email is registered, a password reset link has been sent.';

export async function onRequestPost(context) {
  const { request, env } = context;

  const { allowed } = await checkRateLimit(env, `reset-req:${clientIp(request)}`, {
    maxAttempts: 5,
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
  const user = email
    ? await env.DB.prepare('SELECT id, email FROM users WHERE email = ? AND active = 1').bind(email).first()
    : null;

  if (user) {
    const token = generateOpaqueToken();
    const expiresAt = new Date(Date.now() + RESET_TTL_SECONDS * 1000).toISOString();
    await env.DB.prepare(
      'INSERT INTO password_reset_tokens (id, user_id, expires_at) VALUES (?, ?, ?)'
    ).bind(token, user.id, expiresAt).run();

    const resetUrl = `${new URL(request.url).origin}/reset-password?token=${token}`;

    // Swallow email-send failures (e.g. no instance email key configured yet) — the
    // response to the caller must stay generic either way, but this shouldn't crash the
    // request. An admin can check server logs / their email provider dashboard separately.
    try {
      await sendEmail(env, {
        to: user.email,
        subject: 'Reset your LedgerVoice password',
        text: `Reset your password: ${resetUrl}\n\nThis link expires in 1 hour. If you didn't request this, ignore this email.`,
      });
    } catch {
      // intentionally ignored — see comment above
    }
  }

  return json({ message: GENERIC_MESSAGE });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
