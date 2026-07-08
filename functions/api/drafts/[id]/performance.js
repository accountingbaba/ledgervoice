// GET  /api/drafts/:id/performance — list logged metric entries for a draft (PRD §7.4 step 5,
//      §8.10: "optional... manual-entry pattern").
// POST /api/drafts/:id/performance — log one entry: { platform?, likes?, comments?, reposts?,
//      impressions?, notes? }

import { getSessionUser, requireAuth } from '../../../lib/session.js';

export async function onRequestGet(context) {
  const { request, env, params } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  const draft = await env.DB.prepare('SELECT id FROM drafts WHERE id = ? AND user_id = ?')
    .bind(params.id, user.id).first();
  if (!draft) return json({ error: 'Draft not found' }, 404);

  const rows = await env.DB.prepare(
    'SELECT id, platform, likes, comments, reposts, impressions, notes, logged_at FROM performance_log WHERE draft_id = ? ORDER BY logged_at DESC'
  ).bind(params.id).all();

  return json({ entries: rows.results });
}

export async function onRequestPost(context) {
  const { request, env, params } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  const draft = await env.DB.prepare('SELECT id, status FROM drafts WHERE id = ? AND user_id = ?')
    .bind(params.id, user.id).first();
  if (!draft) return json({ error: 'Draft not found' }, 404);
  if (draft.status !== 'approved') {
    return json({ error: 'Only approved (published) drafts can have performance logged against them' }, 400);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  const toCount = (value) => {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  };

  const id = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO performance_log (id, draft_id, platform, likes, comments, reposts, impressions, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    id, draft.id, body.platform || 'linkedin',
    toCount(body.likes), toCount(body.comments), toCount(body.reposts), toCount(body.impressions),
    body.notes || null
  ).run();

  return json({ success: true, id });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
