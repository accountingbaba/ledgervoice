// GET/POST/PATCH/DELETE /api/admin/compliance-rules — the ICAI compliance ruleset (PRD
// §8.7.1, §8.11) is instance-wide and admin-managed only, distinct from a user's own
// stylistic banned_words list (voice_profiles.banned_words).

import { getSessionUser, requireAdmin } from '../../lib/session.js';

const SEVERITIES = new Set(['block', 'warn']);

export async function onRequestGet(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAdmin(user);
  if (authErr) return authErr;

  const rows = await env.DB.prepare(
    'SELECT id, category, pattern, severity, guidance_note FROM compliance_rules ORDER BY category'
  ).all();
  return json({ compliance_rules: rows.results });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAdmin(user);
  if (authErr) return authErr;

  const body = await readJson(request);
  if (!body) return json({ error: 'Invalid JSON' }, 400);
  if (!body.category || !body.pattern) return json({ error: 'category and pattern are required' }, 400);
  const severity = body.severity || 'block';
  if (!SEVERITIES.has(severity)) return json({ error: "severity must be 'block' or 'warn'" }, 400);

  const id = crypto.randomUUID();
  await env.DB.prepare(
    'INSERT INTO compliance_rules (id, category, pattern, severity, guidance_note) VALUES (?, ?, ?, ?, ?)'
  ).bind(id, body.category, body.pattern, severity, body.guidance_note || null).run();

  return json({ success: true, id });
}

export async function onRequestPatch(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAdmin(user);
  if (authErr) return authErr;

  const body = await readJson(request);
  if (!body) return json({ error: 'Invalid JSON' }, 400);
  if (!body.id) return json({ error: 'id is required' }, 400);
  if (body.severity !== undefined && !SEVERITIES.has(body.severity)) {
    return json({ error: "severity must be 'block' or 'warn'" }, 400);
  }

  const result = await env.DB.prepare(
    `UPDATE compliance_rules SET
       category = COALESCE(?, category),
       pattern = COALESCE(?, pattern),
       severity = COALESCE(?, severity),
       guidance_note = COALESCE(?, guidance_note)
     WHERE id = ?`
  ).bind(body.category ?? null, body.pattern ?? null, body.severity ?? null, body.guidance_note ?? null, body.id).run();

  if (result.meta.changes === 0) return json({ error: 'Rule not found' }, 404);
  return json({ success: true });
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAdmin(user);
  if (authErr) return authErr;

  const body = await readJson(request);
  if (!body) return json({ error: 'Invalid JSON' }, 400);
  if (!body.id) return json({ error: 'id is required' }, 400);

  const result = await env.DB.prepare('DELETE FROM compliance_rules WHERE id = ?').bind(body.id).run();
  if (result.meta.changes === 0) return json({ error: 'Rule not found' }, 404);
  return json({ success: true });
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
