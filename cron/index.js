// Standalone Worker for the daily automated research run — PRD §8.5, §13 (v1.1).
//
// Cloudflare Pages Functions do not support Cron Triggers/scheduled() handlers (confirmed
// against current Cloudflare docs — only plain Workers do). This is deployed as a second,
// separate Worker service (see wrangler.cron.toml) that binds the same D1 database as the
// Pages project; its only job is to fire once a day and loop over active users.

import { runResearchForUser } from '../functions/lib/research.js';

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runDailyResearch(env));
  },
};

async function runDailyResearch(env) {
  const { results: users } = await env.DB.prepare(
    'SELECT id, email, role, active FROM users WHERE active = 1'
  ).all();

  // Sequential, not Promise.all across users — each user's own step already parallelizes its
  // three content-type surfaces internally (research.js:11-14). Scaling note (PRD §8.5): at the
  // expected scale (an individual CA or small firm's few users per instance) one serial loop
  // stays well under Workers' execution-duration limits. If an instance ever grows past roughly
  // a few dozen users, restructure to fan out via Cloudflare Queues instead (verify current
  // Queues pricing/free-tier terms first — instance cost must stay at $0, PRD §8.5).
  for (const user of users) {
    try {
      await runResearchForUser(env, user);
    } catch (err) {
      // Isolated per-user failure (PRD §8.5) — bad/missing key, provider outage, etc. must
      // never block the run for other users.
      console.error(`Daily research run failed for user ${user.id}:`, err);
    }
  }
}
