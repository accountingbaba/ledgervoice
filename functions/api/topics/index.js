// GET /api/topics — PRD §8.4: instance-wide topic catalogue (with exclusivity tags),
// the curated default sources per topic, and the current user's own enabled/custom sources.

import { getSessionUser, requireAuth } from '../../lib/session.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  const [topics, curatedSources, userSources] = await Promise.all([
    env.DB.prepare('SELECT key, label, exclusivity FROM topics ORDER BY label').all(),
    env.DB.prepare('SELECT id, topic_key, domain, label FROM curated_sources ORDER BY topic_key').all(),
    env.DB.prepare(
      'SELECT id, topic_key, url, is_custom, enabled FROM user_sources WHERE user_id = ? ORDER BY topic_key'
    ).bind(user.id).all(),
  ]);

  return json({
    topics: topics.results,
    curated_sources: curatedSources.results,
    user_sources: userSources.results,
  });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
