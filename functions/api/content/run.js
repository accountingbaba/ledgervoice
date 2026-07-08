// POST /api/content/run — "Run Now" (PRD §7.3): triggers the same research step as the
// daily cron, on demand, for the logged-in user only. Rate-limited so it can't be used to
// spam the underlying search/LLM APIs.

import { getSessionUser, requireAuth } from '../../lib/session.js';
import { checkRateLimit, rateLimitedResponse } from '../../lib/rateLimit.js';
import { runResearchForUser } from '../../lib/research.js';

const MAX_RUNS = 6;
const WINDOW_SECONDS = 60 * 60; // 6 manual runs per hour per user

export async function onRequestPost(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  const { allowed } = await checkRateLimit(env, `content_run:${user.id}`, {
    maxAttempts: MAX_RUNS,
    windowSeconds: WINDOW_SECONDS,
  });
  if (!allowed) return rateLimitedResponse();

  const summary = await runResearchForUser(env, user);
  return json({ success: true, ...summary });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
