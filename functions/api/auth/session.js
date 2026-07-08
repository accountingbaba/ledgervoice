// GET /api/auth/session — "who am I" check, used by the frontend on load to restore auth state.

import { getSessionUser } from '../../lib/session.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);

  if (!user) {
    return new Response(JSON.stringify({ user: null }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(
    JSON.stringify({ user: { id: user.id, email: user.email, role: user.role } }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
}
