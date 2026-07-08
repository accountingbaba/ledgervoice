import { describe, it, expect } from 'vitest';
import { getPrompt, voiceProfileBlock, buildGenerationSystemPrompt, DEFAULT_PROMPTS } from '../functions/lib/prompts.js';

function mockEnv(row) {
  return {
    DB: {
      prepare() {
        return { bind: () => ({ first: async () => row }) };
      },
    },
  };
}

describe('getPrompt', () => {
  it('falls back to the bundled default when no override exists', async () => {
    const value = await getPrompt(mockEnv(null), 'user-1', 'prompt_news_commentary');
    expect(value).toBe(DEFAULT_PROMPTS.prompt_news_commentary);
  });

  it('uses a stored override when one exists', async () => {
    const value = await getPrompt(mockEnv({ value: 'Custom instance/user prompt.' }), 'user-1', 'prompt_news_commentary');
    expect(value).toBe('Custom instance/user prompt.');
  });
});

describe('voiceProfileBlock', () => {
  it('renders the key voice-profile fields into a system-prompt block', () => {
    const profile = {
      name: 'Asha Mehta',
      designation: 'CA',
      firm_name: 'Mehta & Associates',
      specializations: JSON.stringify(['gst', 'direct_tax']),
      tone: 'formal',
      audience: 'sme_clients',
      signature_line: '— Asha',
      banned_words: JSON.stringify(['guaranteed']),
    };
    const block = voiceProfileBlock(profile);
    expect(block).toContain('Asha Mehta');
    expect(block).toContain('Mehta & Associates');
    expect(block).toContain('formal');
    expect(block).toContain('— Asha');
    expect(block).toContain('guaranteed');
  });

  it('handles a null profile without throwing', () => {
    expect(voiceProfileBlock(null)).toBe('');
  });
});

describe('buildGenerationSystemPrompt', () => {
  it('combines the content-type default with the voice profile block', async () => {
    const profile = { name: 'Asha Mehta', specializations: '[]', banned_words: '[]' };
    const system = await buildGenerationSystemPrompt(mockEnv(null), 'user-1', 'news', profile);
    expect(system).toContain(DEFAULT_PROMPTS.prompt_news_commentary);
    expect(system).toContain('Asha Mehta');
  });
});
