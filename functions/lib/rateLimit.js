// Rate limiting for auth endpoints — PRD §8.1: blocks brute-force login attempts and
// signup spam, necessary since signup is fully open on a public URL.
//
// Single atomic UPSERT via RETURNING (D1/SQLite supports this) so the check is safe under
// concurrent requests without needing a separate read-then-write round trip.

export async function checkRateLimit(env, key, { maxAttempts, windowSeconds }) {
  const now = new Date();
  const nowIso = now.toISOString();

  const row = await env.DB.prepare(
    `INSERT INTO rate_limits (rl_key, count, window_start) VALUES (?, 1, ?)
     ON CONFLICT(rl_key) DO UPDATE SET
       count = CASE
         WHEN (unixepoch(?) - unixepoch(window_start)) > ? THEN 1
         ELSE count + 1
       END,
       window_start = CASE
         WHEN (unixepoch(?) - unixepoch(window_start)) > ? THEN ?
         ELSE window_start
       END
     RETURNING count`
  ).bind(key, nowIso, nowIso, windowSeconds, nowIso, windowSeconds, nowIso).first();

  const count = row?.count ?? 1;
  return { allowed: count <= maxAttempts, count };
}

export function clientIp(request) {
  return request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'unknown';
}

export function rateLimitedResponse() {
  return new Response(JSON.stringify({ error: 'Too many attempts — please try again later' }), {
    status: 429,
    headers: { 'Content-Type': 'application/json' },
  });
}
