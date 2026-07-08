import { describe, it, expect } from 'vitest';
import {
  SESSION_COOKIE,
  getCookie,
  buildSessionCookie,
  buildClearCookie,
  getSessionUser,
  requireAuth,
  requireAdmin,
} from '../functions/lib/session.js';

function mockRequest(cookieHeader) {
  return { headers: { get: (name) => (name === 'Cookie' ? cookieHeader : null) } };
}

function mockEnv(row) {
  return {
    DB: {
      prepare() {
        return { bind: () => ({ first: async () => row }) };
      },
    },
  };
}

describe('getCookie', () => {
  it('reads the named cookie out of a multi-cookie header', () => {
    const req = mockRequest(`foo=bar; ${SESSION_COOKIE}=tok123; baz=qux`);
    expect(getCookie(req, SESSION_COOKIE)).toBe('tok123');
  });

  it('returns null when the cookie is absent', () => {
    const req = mockRequest('foo=bar');
    expect(getCookie(req, SESSION_COOKIE)).toBeNull();
  });

  it('returns null when there is no Cookie header at all', () => {
    const req = mockRequest(undefined);
    expect(getCookie(req, SESSION_COOKIE)).toBeNull();
  });

  it('decodes URL-encoded cookie values', () => {
    const req = mockRequest(`${SESSION_COOKIE}=${encodeURIComponent('a/b+c')}`);
    expect(getCookie(req, SESSION_COOKIE)).toBe('a/b+c');
  });
});

describe('buildSessionCookie / buildClearCookie', () => {
  it('builds a cookie with the security flags set', () => {
    const cookie = buildSessionCookie('tok123');
    expect(cookie).toContain(`${SESSION_COOKIE}=tok123`);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).toContain('SameSite=Lax');
  });

  it('builds a clearing cookie with Max-Age=0', () => {
    expect(buildClearCookie()).toContain('Max-Age=0');
  });
});

describe('getSessionUser', () => {
  it('returns null when there is no session cookie', async () => {
    const user = await getSessionUser(mockRequest(undefined), mockEnv({ id: 1, active: 1 }));
    expect(user).toBeNull();
  });

  it('returns null when the session/user lookup finds no row', async () => {
    const req = mockRequest(`${SESSION_COOKIE}=tok123`);
    const user = await getSessionUser(req, mockEnv(null));
    expect(user).toBeNull();
  });

  it('returns null when the matched user is inactive', async () => {
    const req = mockRequest(`${SESSION_COOKIE}=tok123`);
    const user = await getSessionUser(req, mockEnv({ id: 1, active: 0 }));
    expect(user).toBeNull();
  });

  it('returns the user row when session is valid and user is active', async () => {
    const req = mockRequest(`${SESSION_COOKIE}=tok123`);
    const row = { id: 1, email: 'a@b.com', role: 'user', active: 1 };
    const user = await getSessionUser(req, mockEnv(row));
    expect(user).toEqual(row);
  });
});

describe('requireAuth', () => {
  it('returns a 401 response when there is no user', async () => {
    const res = requireAuth(null);
    expect(res.status).toBe(401);
    expect((await res.json()).error).toMatch(/not authenticated/i);
  });

  it('returns null (no error) when a user is present', () => {
    expect(requireAuth({ id: 1 })).toBeNull();
  });
});

describe('requireAdmin', () => {
  it('returns a 401 when there is no user', async () => {
    const res = requireAdmin(null);
    expect(res.status).toBe(401);
  });

  it('returns a 403 when the user is not an admin', async () => {
    const res = requireAdmin({ id: 1, role: 'user' });
    expect(res.status).toBe(403);
    expect((await res.json()).error).toMatch(/admin/i);
  });

  it('returns null when the user is an admin', () => {
    expect(requireAdmin({ id: 1, role: 'admin' })).toBeNull();
  });
});
