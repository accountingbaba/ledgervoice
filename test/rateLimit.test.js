import { describe, it, expect } from 'vitest';
import { checkRateLimit, clientIp, rateLimitedResponse } from '../functions/lib/rateLimit.js';

// Mimics the SQLite `INSERT ... ON CONFLICT DO UPDATE ... RETURNING count` upsert:
// tracks a single row's count across calls so we can exercise the window-reset behavior.
function mockEnv() {
  let count = null;
  return {
    DB: {
      prepare() {
        return {
          bind: (...args) => ({
            first: async () => {
              count = count === null ? 1 : count + 1;
              return { count };
            },
          }),
        };
      },
    },
  };
}

describe('checkRateLimit', () => {
  it('allows requests while under the max attempts', async () => {
    const env = mockEnv();
    const result = await checkRateLimit(env, 'ip:1.2.3.4', { maxAttempts: 5, windowSeconds: 60 });
    expect(result.allowed).toBe(true);
    expect(result.count).toBe(1);
  });

  it('disallows once the count exceeds max attempts', async () => {
    const env = mockEnv();
    let result;
    for (let i = 0; i < 6; i++) {
      result = await checkRateLimit(env, 'ip:1.2.3.4', { maxAttempts: 5, windowSeconds: 60 });
    }
    expect(result.count).toBe(6);
    expect(result.allowed).toBe(false);
  });
});

describe('clientIp', () => {
  it('prefers cf-connecting-ip when present', () => {
    const req = { headers: new Map([['cf-connecting-ip', '1.1.1.1'], ['x-forwarded-for', '2.2.2.2']]) };
    req.headers.get = Map.prototype.get.bind(req.headers);
    expect(clientIp(req)).toBe('1.1.1.1');
  });

  it('falls back to x-forwarded-for', () => {
    const req = { headers: new Map([['x-forwarded-for', '2.2.2.2']]) };
    req.headers.get = Map.prototype.get.bind(req.headers);
    expect(clientIp(req)).toBe('2.2.2.2');
  });

  it('falls back to "unknown" when neither header is present', () => {
    const req = { headers: new Map() };
    req.headers.get = Map.prototype.get.bind(req.headers);
    expect(clientIp(req)).toBe('unknown');
  });
});

describe('rateLimitedResponse', () => {
  it('returns a 429 with an error message', async () => {
    const res = rateLimitedResponse();
    expect(res.status).toBe(429);
    expect((await res.json()).error).toMatch(/too many attempts/i);
  });
});
