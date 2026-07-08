// Transactional email — PRD §8.3: instance-level BYOK key (not per-user), used only for
// account verification / password-reset emails. Called over HTTP since Workers cannot make
// raw SMTP/TCP connections (PRD §10).

import { decryptSecret } from './crypto.js';

export async function sendEmail(env, { to, subject, text }) {
  const keyRow = await env.DB.prepare(
    `SELECT provider, encrypted_value, iv FROM api_keys
     WHERE user_id IS NULL AND provider IN ('email_resend', 'email_brevo')
     LIMIT 1`
  ).first();

  if (!keyRow) {
    throw new Error(
      'No instance-level email API key configured — an admin must add one under Settings > API Keys before password reset emails can be sent.'
    );
  }

  const apiKey = await decryptSecret(keyRow.encrypted_value, keyRow.iv, env.ENCRYPTION_KEY);

  if (keyRow.provider === 'email_resend') {
    return sendViaResend(apiKey, { to, subject, text });
  }
  return sendViaBrevo(apiKey, { to, subject, text });
}

async function sendViaResend(apiKey, { to, subject, text }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ from: 'LedgerVoice <onboarding@resend.dev>', to: [to], subject, text }),
  });
  if (!res.ok) throw new Error(`Resend error ${res.status}: ${await res.text()}`);
  return res.json();
}

async function sendViaBrevo(apiKey, { to, subject, text }) {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'api-key': apiKey },
    body: JSON.stringify({
      sender: { email: 'no-reply@ledgervoice.local', name: 'LedgerVoice' },
      to: [{ email: to }],
      subject,
      textContent: text,
    }),
  });
  if (!res.ok) throw new Error(`Brevo error ${res.status}: ${await res.text()}`);
  return res.json();
}
