import { describe, it, expect } from 'vitest';
import { scoreSeo, scoreAeo, checkIcaiCompliance, pushPullAdvisory } from '../functions/lib/checks.js';

// Mirrors schema/seed.sql's compliance_rules seed data (PRD §8.7.1) — kept in sync manually
// since these are the actual rules the ICAI compliance check is required to catch.
const COMPLIANCE_RULES = [
  { id: 'cr-01', category: 'testimonials_client_refs', pattern: 'named client, client endorsement, or before/after client story', severity: 'block', guidance_note: 'Never name or imply a specific client.' },
  { id: 'cr-02', category: 'superiority_comparative', pattern: 'leading firm|best firm|top rated|no\\. ?1|number one|unmatched|unrivalled', severity: 'block', guidance_note: 'No unverifiable superiority claims.' },
  { id: 'cr-03', category: 'fees_pricing', pattern: 'free consultation|at the lowest fees|₹\\s?\\d|discount', severity: 'block', guidance_note: 'No fee figures or discounts.' },
  { id: 'cr-08', category: 'non_ca_business_firewall', pattern: 'CA prefix/practice mentioned alongside a configured non-CA venture name', severity: 'block', guidance_note: 'Flag CA + non-CA venture cross-promotion.' },
  { id: 'cr-09', category: 'push_mode_exclusive_service', pattern: 'exclusive-topic content repurposed to a push channel', severity: 'warn', guidance_note: 'Push-mode distribution is not permitted for CA-exclusive services.' },
  { id: 'cr-10', category: 'dignity', pattern: 'profanity, inflammatory language, or personal attacks', severity: 'block', guidance_note: 'Flag derogatory tone.' },
];

function mockEnv(rows = COMPLIANCE_RULES) {
  return {
    DB: {
      prepare(sql) {
        const api = {
          bind: () => api,
          all: async () => ({ results: rows }),
          first: async () => rows[0] ?? null,
        };
        return api;
      },
    },
  };
}

describe('scoreSeo', () => {
  it('scores a well-formed post higher than a bare one-liner', () => {
    const good = Array(120).fill('GST compliance matters for every small business owner.').join(' ').slice(0, 900) +
      '\n\nHere is why it matters.\n\nWhat has your experience been with this?';
    const bad = 'GST changed.';
    expect(scoreSeo(good).score).toBeGreaterThan(scoreSeo(bad).score);
  });

  it('rewards keyword presence', () => {
    const withKeyword = 'This post is all about GST compliance for small businesses and why it matters daily.';
    const { score: withScore } = scoreSeo(withKeyword, { keywords: ['GST'] });
    const { score: withoutScore } = scoreSeo(withKeyword, { keywords: ['SEBI'] });
    expect(withScore).toBeGreaterThan(withoutScore);
  });
});

describe('scoreAeo', () => {
  it('rewards a direct-answer opening with specific facts and a list', () => {
    const strong = 'Section 43B(h) requires payment within 45 days.\n1. Applies to micro enterprises\n2. Effective from 1 April 2026';
    const weak = 'So here is a thought I had recently about business.';
    expect(scoreAeo(strong).score).toBeGreaterThan(scoreAeo(weak).score);
  });
});

describe('checkIcaiCompliance', () => {
  it('flags superiority/comparative language', async () => {
    const result = await checkIcaiCompliance(mockEnv(), 'We are the best firm for all your tax needs.', {});
    expect(result.flag).toBe('Flagged');
    expect(result.notes.some((n) => n.category === 'superiority_comparative')).toBe(true);
  });

  it('flags fee/pricing mentions', async () => {
    const result = await checkIcaiCompliance(mockEnv(), 'Book a free consultation today.', {});
    expect(result.flag).toBe('Flagged');
  });

  it('leaves clean educational content unflagged', async () => {
    const result = await checkIcaiCompliance(
      mockEnv(),
      'Section 43B(h) requires timely payment to micro and small enterprises for deduction eligibility.',
      {}
    );
    expect(result.flag).toBe('Clean');
    expect(result.notes).toHaveLength(0);
  });

  it('applies the non-CA-business firewall when a configured venture is named alongside the CA designation', async () => {
    const profile = { other_ventures: JSON.stringify(['QuickPrep Academy']) };
    const result = await checkIcaiCompliance(
      mockEnv(),
      'As a CA, I also run QuickPrep Academy on the side.',
      profile
    );
    expect(result.flag).toBe('Flagged');
    expect(result.notes.some((n) => n.category === 'non_ca_business_firewall')).toBe(true);
  });

  it('does not apply the firewall when no venture name appears in the text', async () => {
    const profile = { other_ventures: JSON.stringify(['QuickPrep Academy']) };
    const result = await checkIcaiCompliance(mockEnv(), 'As a CA, here is a GST update.', profile);
    expect(result.notes.some((n) => n.category === 'non_ca_business_firewall')).toBe(false);
  });

  it('never surfaces the push/pull rule at generation time — that is repurpose-time only', async () => {
    const result = await checkIcaiCompliance(mockEnv(), 'Statutory audit season is here.', {});
    expect(result.notes.some((n) => n.category === 'push_mode_exclusive_service')).toBe(false);
  });
});

describe('pushPullAdvisory', () => {
  it('warns for an exclusive-topic post repurposed to WhatsApp', async () => {
    const env = mockEnv([{ guidance_note: 'Push-mode distribution is not permitted for CA-exclusive services.' }]);
    const note = await pushPullAdvisory(env, { topicExclusivity: 'exclusive', channel: 'whatsapp' });
    expect(note).toBeTruthy();
  });

  it('does not warn for a non-exclusive topic', async () => {
    const env = mockEnv([{ guidance_note: 'x' }]);
    const note = await pushPullAdvisory(env, { topicExclusivity: 'non_exclusive', channel: 'whatsapp' });
    expect(note).toBeNull();
  });

  it('does not warn for a non-push channel', async () => {
    const env = mockEnv([{ guidance_note: 'x' }]);
    const note = await pushPullAdvisory(env, { topicExclusivity: 'exclusive', channel: 'linkedin' });
    expect(note).toBeNull();
  });
});
