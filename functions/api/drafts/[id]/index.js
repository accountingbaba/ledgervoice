// GET    /api/drafts/:id — single draft, all check results (PRD §7.4 draft workspace)
// DELETE /api/drafts/:id — discard a draft (does not touch its content_item's exclusion state)

import { getSessionUser, requireAuth } from '../../../lib/session.js';
import { deserializeDraft } from '../../../lib/generate.js';

export async function onRequestGet(context) {
  const { request, env, params } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  const draft = await env.DB.prepare('SELECT * FROM drafts WHERE id = ? AND user_id = ?')
    .bind(params.id, user.id).first();
  if (!draft) return json({ error: 'Draft not found' }, 404);

  return json({ draft: deserializeDraft(draft) });
}

export async function onRequestDelete(context) {
  const { request, env, params } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  const result = await env.DB.prepare('DELETE FROM drafts WHERE id = ? AND user_id = ?')
    .bind(params.id, user.id).run();
  if (result.meta.changes === 0) return json({ error: 'Draft not found' }, 404);
  return json({ success: true });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
