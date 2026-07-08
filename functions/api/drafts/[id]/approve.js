// POST /api/drafts/:id/approve — PRD §8.10: draft/reviewed → approved. Adds the content
// item's source to the user's exclusions so it's never resurfaced by future research runs.

import { getSessionUser, requireAuth } from '../../../lib/session.js';
import { deserializeDraft } from '../../../lib/generate.js';

const EXCLUSION_TYPE_BY_CONTENT_TYPE = {
  news: 'source_url',
  concept: 'concept_id',
  deadline: 'deadline_instance',
};

export async function onRequestPost(context) {
  const { request, env, params } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  const draft = await env.DB.prepare('SELECT * FROM drafts WHERE id = ? AND user_id = ?')
    .bind(params.id, user.id).first();
  if (!draft) return json({ error: 'Draft not found' }, 404);
  if (!draft.base_post) return json({ error: 'Draft has no post to approve yet' }, 400);
  if (draft.status === 'approved') return json({ draft: deserializeDraft(draft) });

  await env.DB.prepare("UPDATE drafts SET status = 'approved', approved_at = datetime('now') WHERE id = ?")
    .bind(draft.id).run();

  const contentItem = await env.DB.prepare('SELECT * FROM content_items WHERE id = ?')
    .bind(draft.content_item_id).first();
  if (contentItem?.source_ref) {
    const exclusionType = EXCLUSION_TYPE_BY_CONTENT_TYPE[contentItem.type];
    if (exclusionType) {
      await env.DB.prepare(
        'INSERT OR IGNORE INTO exclusions (id, user_id, type, value, reason) VALUES (?, ?, ?, ?, ?)'
      ).bind(crypto.randomUUID(), user.id, exclusionType, contentItem.source_ref, 'approved').run();
    }
  }

  const updated = await env.DB.prepare('SELECT * FROM drafts WHERE id = ?').bind(draft.id).first();
  return json({ draft: deserializeDraft(updated) });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
