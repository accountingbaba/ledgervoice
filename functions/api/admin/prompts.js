// GET   /api/admin/prompts — instance-default system prompts, one per content
//        type/check (PRD §8.6, §8.11) — merges any stored override (prompts.user_id IS NULL)
//        over the DEFAULT_PROMPTS fallback, same resolution order as getPrompt() (prompts.js:48-53).
// PATCH /api/admin/prompts — upsert an instance-default override: { key, value }

import { getSessionUser, requireAdmin } from '../../lib/session.js';
import { DEFAULT_PROMPTS } from '../../lib/prompts.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAdmin(user);
  if (authErr) return authErr;

  const rows = await env.DB.prepare(
    'SELECT key, value, category, label, updated_at FROM prompts WHERE user_id IS NULL'
  ).all();
  const overrides = Object.fromEntries(rows.results.map((r) => [r.key, r]));

  const prompts = Object.keys(DEFAULT_PROMPTS).map((key) => ({
    key,
    value: overrides[key]?.value ?? DEFAULT_PROMPTS[key],
    is_override: Boolean(overrides[key]),
    updated_at: overrides[key]?.updated_at ?? null,
  }));

  return json({ prompts });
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

  const { key, value } = body || {};
  if (!key || !(key in DEFAULT_PROMPTS)) return json({ error: `Unknown prompt key: ${key}` }, 400);
  if (!value || typeof value !== 'string' || !value.trim()) {
    return json({ error: 'A non-empty value is required' }, 400);
  }

  // Instance-default rows have user_id = NULL, and SQLite's UNIQUE(key, user_id) constraint
  // treats NULLs as distinct — ON CONFLICT never fires for them (same gotcha documented in
  // functions/api/keys/index.js:57-60), so upsert explicitly instead.
  const existing = await env.DB.prepare(
    'SELECT id FROM prompts WHERE key = ? AND user_id IS NULL'
  ).bind(key).first();
  if (existing) {
    await env.DB.prepare("UPDATE prompts SET value = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(value.trim(), existing.id).run();
  } else {
    await env.DB.prepare('INSERT INTO prompts (id, key, value, user_id) VALUES (?, ?, ?, NULL)')
      .bind(crypto.randomUUID(), key, value.trim()).run();
  }

  return json({ success: true });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
