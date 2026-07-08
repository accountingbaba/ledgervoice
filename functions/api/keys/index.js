// GET    /api/keys — list configured providers (masked, never plaintext) — PRD §8.3
// POST   /api/keys — add/update a key: { provider, value }
// DELETE /api/keys — remove a key: { provider }

import { getSessionUser, requireAuth } from '../../lib/session.js';
import { encryptSecret, maskSecret } from '../../lib/crypto.js';
import { isValidProvider, providerScope, checkImageCapability } from '../../lib/providers.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  // A user's own keys, plus read-only visibility into whether an instance-level email key
  // exists (so a non-admin can at least see password-reset emails are configured) — but
  // never its value, and non-admins can't set/change it (enforced in POST/DELETE below).
  const rows = await env.DB.prepare(
    `SELECT provider, last4, updated_at FROM api_keys WHERE user_id = ? OR user_id IS NULL`
  ).bind(user.id).all();

  const imageCapability = await checkImageCapability(env, user.id);

  return json({ keys: rows.results, image_capability: imageCapability });
}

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

  const { provider, value } = body || {};
  if (!isValidProvider(provider)) return json({ error: `Unknown provider: ${provider}` }, 400);
  if (!value || typeof value !== 'string' || value.trim().length < 4) {
    return json({ error: 'A valid key value is required' }, 400);
  }

  const scope = providerScope(provider);
  if (scope === 'instance' && user.role !== 'admin') {
    return json({ error: 'Only an admin can configure instance-level providers (e.g. email)' }, 403);
  }

  const ownerId = scope === 'instance' ? null : user.id;
  const trimmed = value.trim();
  const { ciphertext, iv } = await encryptSecret(trimmed, env.ENCRYPTION_KEY);
  const last4 = maskSecret(trimmed);
  const id = crypto.randomUUID();

  // ownerId can be NULL for instance-level keys, so the UNIQUE(user_id, provider) constraint
  // doesn't fire as expected with NULL (SQLite treats NULLs as distinct in unique indexes) —
  // handle instance-level upsert explicitly instead of relying on ON CONFLICT there.
  if (ownerId === null) {
    const existing = await env.DB.prepare(
      'SELECT id FROM api_keys WHERE user_id IS NULL AND provider = ?'
    ).bind(provider).first();
    if (existing) {
      await env.DB.prepare(
        "UPDATE api_keys SET encrypted_value = ?, iv = ?, last4 = ?, updated_at = datetime('now') WHERE id = ?"
      ).bind(ciphertext, iv, last4, existing.id).run();
    } else {
      await env.DB.prepare(
        'INSERT INTO api_keys (id, user_id, provider, encrypted_value, iv, last4) VALUES (?, NULL, ?, ?, ?, ?)'
      ).bind(id, provider, ciphertext, iv, last4).run();
    }
  } else {
    await env.DB.prepare(
      `INSERT INTO api_keys (id, user_id, provider, encrypted_value, iv, last4) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, provider) DO UPDATE SET
         encrypted_value = excluded.encrypted_value, iv = excluded.iv, last4 = excluded.last4,
         updated_at = datetime('now')`
    ).bind(id, ownerId, provider, ciphertext, iv, last4).run();
  }

  return json({ success: true, provider, last4 });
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

  const { provider } = body || {};
  if (!isValidProvider(provider)) return json({ error: `Unknown provider: ${provider}` }, 400);

  const scope = providerScope(provider);
  if (scope === 'instance') {
    if (user.role !== 'admin') return json({ error: 'Only an admin can remove instance-level providers' }, 403);
    await env.DB.prepare('DELETE FROM api_keys WHERE user_id IS NULL AND provider = ?').bind(provider).run();
  } else {
    await env.DB.prepare('DELETE FROM api_keys WHERE user_id = ? AND provider = ?').bind(user.id, provider).run();
  }

  return json({ success: true });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
