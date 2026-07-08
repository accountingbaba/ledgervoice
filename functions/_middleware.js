// Runs before every /api/* request.
//
// CSRF (PRD §8.1): sessions are cookie-based, so state-changing requests require a custom
// header the browser won't attach on a cross-site form submission or auto-navigation —
// combined with the session cookie's SameSite=Lax, this covers CSRF without needing a
// separate per-request CSRF token to generate/validate.

const CSRF_HEADER = 'x-lv-request';
const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export async function onRequest(context) {
  const { request, next } = context;
  const url = new URL(request.url);

  if (!url.pathname.startsWith('/api/')) return next();

  // Cookie-based sessions require credentialed CORS requests (`fetch(..., { credentials:
  // 'include' })`), and the CORS spec disallows the `*` wildcard origin whenever
  // Access-Control-Allow-Credentials is true — browsers reject that combination outright.
  // So the actual request Origin must be echoed back specifically, not wildcarded.
  const origin = request.headers.get('Origin');

  if (request.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders(origin) });
  }

  if (STATE_CHANGING_METHODS.has(request.method) && !request.headers.get(CSRF_HEADER)) {
    return new Response(JSON.stringify({ error: 'Missing required request header' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) },
    });
  }

  const response = await next();
  const newHeaders = new Headers(response.headers);
  Object.entries(corsHeaders(origin)).forEach(([k, v]) => newHeaders.set(k, v));
  return new Response(response.body, { status: response.status, headers: newHeaders });
}

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin || 'null',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, x-lv-request',
    'Access-Control-Allow-Credentials': 'true',
    Vary: 'Origin',
  };
}
