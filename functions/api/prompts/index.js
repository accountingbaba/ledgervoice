// GET    /api/prompts — this user's effective system prompts (PRD §7.6 Settings > Prompts
//        (advanced), §8.6) — for each key, the resolved value (this user's own override, else
//        the instance default, else the bundled DEFAULT_PROMPTS fallback — same resolution
//        order as getPrompt()) plus whether this user has their own override set.
// PATCH  /api/prompts — set this user's own override: { key, value }
// DELETE /api/prompts — revert this user's own override back to the instance default: { key }

import { getSessionUser, requireAuth } from '../../lib/session.js';
import { DEFAULT_PROMPTS, getPrompt } from '../../lib/prompts.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  const rows = await env.DB.prepare('SELECT key FROM prompts WHERE user_id = ?').bind(user.id).all();
  const ownOverrideKeys = new Set(rows.results.map((r) => r.key));

  const prompts = await Promise.all(
    Object.keys(DEFAULT_PROMPTS).map(async (key) => ({
      key,
      value: await getPrompt(env, user.id, key),
      is_override: ownOverrideKeys.has(key),
    }))
  );

  return json({ prompts });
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

  const { key, value } = body || {};
  if (!key || !(key in DEFAULT_PROMPTS)) return json({ error: `Unknown prompt key: ${key}` }, 400);
  if (!value || typeof value !== 'string' || !value.trim()) {
    return json({ error: 'A non-empty value is required' }, 400);
  }

  await env.DB.prepare(
    `INSERT INTO prompts (id, key, value, user_id) VALUES (?, ?, ?, ?)
     ON CONFLICT(key, user_id) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  ).bind(crypto.randomUUID(), key, value.trim(), user.id).run();

  return json({ success: true });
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

  const { key } = body || {};
  if (!key || !(key in DEFAULT_PROMPTS)) return json({ error: `Unknown prompt key: ${key}` }, 400);

  await env.DB.prepare('DELETE FROM prompts WHERE key = ? AND user_id = ?').bind(key, user.id).run();

  return json({ success: true });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
