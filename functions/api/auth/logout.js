// POST /api/auth/logout

import { getCookie, deleteSession, buildClearCookie, SESSION_COOKIE } from '../../lib/session.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  const token = getCookie(request, SESSION_COOKIE);
  await deleteSession(env, token);

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Set-Cookie': buildClearCookie() },
  });
}
