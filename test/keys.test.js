import { describe, it, expect } from 'vitest';
import { encryptSecret } from '../functions/lib/crypto.js';
import { getUserKey, getActiveLlmProvider } from '../functions/lib/keys.js';

const ENCRYPTION_KEY = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';

function mockEnv({ firstRow = null, allRows = [] } = {}) {
  return {
    ENCRYPTION_KEY,
    DB: {
      prepare() {
        const api = {
          bind: () => api,
          first: async () => firstRow,
          all: async () => ({ results: allRows }),
        };
        return api;
      },
    },
  };
}

describe('getUserKey', () => {
  it('returns null when the user has no key stored for that provider', async () => {
    const key = await getUserKey(mockEnv({ firstRow: null }), 'user-1', 'llm_claude');
    expect(key).toBeNull();
  });

  it('decrypts and returns the stored key', async () => {
    const { ciphertext, iv } = await encryptSecret('sk-real-key', ENCRYPTION_KEY);
    const env = mockEnv({ firstRow: { encrypted_value: ciphertext, iv } });
    const key = await getUserKey(env, 'user-1', 'llm_claude');
    expect(key).toBe('sk-real-key');
  });
});

describe('getActiveLlmProvider', () => {
  it('returns null when no LLM provider is configured', async () => {
    const provider = await getActiveLlmProvider(mockEnv({ allRows: [] }), 'user-1');
    expect(provider).toBeNull();
  });

  it('prefers llm_gemini when both are configured', async () => {
    const env = mockEnv({ allRows: [{ provider: 'llm_claude' }, { provider: 'llm_gemini' }] });
    expect(await getActiveLlmProvider(env, 'user-1')).toBe('llm_gemini');
  });

  it('falls back to llm_claude when only that is configured', async () => {
    const env = mockEnv({ allRows: [{ provider: 'llm_claude' }] });
    expect(await getActiveLlmProvider(env, 'user-1')).toBe('llm_claude');
  });
});
