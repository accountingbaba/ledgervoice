import { describe, it, expect, vi } from 'vitest';

// research.js's runResearchForUser() calls surfaceNews() too, which hits functions/lib/search.js
// (a real network call) — mock that module so these tests stay hermetic and only exercise the
// concept/deadline surfacing logic under test.
vi.mock('../functions/lib/search.js', () => ({ researchNews: vi.fn(async () => []) }));

const { surfaceNextConcept, surfaceUpcomingDeadlines } = await import('../functions/lib/research.js');

// research.js issues several distinct queries per function call (user_sources, exclusions,
// content_items, concepts/deadlines_calendar), unlike the single-query mocks in
// checks.test.js/prompts.test.js — this mock dispatches by matching a substring of the SQL text
// against a table supplied by each test, and records every INSERT for assertions.
function mockEnv(tables) {
  const inserted = [];
  return {
    inserted,
    DB: {
      prepare(sql) {
        const api = {
          bind: (...args) => {
            api._args = args;
            return api;
          },
          all: async () => ({ results: resolveRows(sql, api._args) }),
          first: async () => resolveRows(sql, api._args)[0] ?? null,
          run: async () => {
            if (/^INSERT INTO content_items/.test(sql.trim())) {
              // type is a SQL literal in this statement (e.g. "'concept'"), not a bound
              // placeholder — pull it out of the SQL text itself.
              const type = sql.match(/'(news|concept|deadline)'/)[1];
              const [, user_id, topic_key, source_ref, label, summary] = api._args;
              inserted.push({ user_id, type, topic_key, source_ref, label, summary });
            }
            return { success: true };
          },
        };
        return api;
      },
    },
  };

  function resolveRows(sql, args) {
    if (/FROM user_sources/.test(sql)) return tables.user_sources || [];
    if (/FROM exclusions/.test(sql)) return tables.exclusions || [];
    if (/FROM content_items/.test(sql)) return tables.content_items || [];
    if (/FROM concepts/.test(sql)) {
      const [topicKey] = args;
      return (tables.concepts || []).filter((c) => c.topic_key === topicKey);
    }
    if (/FROM deadlines_calendar/.test(sql)) return tables.deadlines_calendar || [];
    return [];
  }
}

const USER = { id: 'user-1' };

describe('surfaceNextConcept', () => {
  it('inserts the next not-yet-surfaced, not-excluded concept for each enabled topic', async () => {
    const env = mockEnv({
      user_sources: [{ topic_key: 'gst' }],
      exclusions: [],
      content_items: [],
      concepts: [
        { id: 'cn-01', topic_key: 'gst', title: 'GST ITC mistakes', prompt_seed: 'seed' },
        { id: 'cn-02', topic_key: 'gst', title: 'E-invoicing threshold', prompt_seed: 'seed2' },
      ],
    });

    const count = await surfaceNextConcept(env, USER);

    expect(count).toBe(1);
    expect(env.inserted).toHaveLength(1);
    expect(env.inserted[0]).toMatchObject({ type: 'concept', topic_key: 'gst', source_ref: 'cn-01' });
  });

  it('skips a concept that is already excluded or already surfaced', async () => {
    const env = mockEnv({
      user_sources: [{ topic_key: 'gst' }],
      exclusions: [{ value: 'cn-01' }],
      content_items: [{ source_ref: 'cn-02' }],
      concepts: [
        { id: 'cn-01', topic_key: 'gst', title: 'Excluded concept', prompt_seed: 'seed' },
        { id: 'cn-02', topic_key: 'gst', title: 'Already surfaced', prompt_seed: 'seed2' },
        { id: 'cn-03', topic_key: 'gst', title: 'Next up', prompt_seed: 'seed3' },
      ],
    });

    const count = await surfaceNextConcept(env, USER);

    expect(count).toBe(1);
    expect(env.inserted[0].source_ref).toBe('cn-03');
  });

  it('returns 0 when the user has no enabled topics', async () => {
    const env = mockEnv({ user_sources: [] });
    expect(await surfaceNextConcept(env, USER)).toBe(0);
    expect(env.inserted).toHaveLength(0);
  });
});

describe('surfaceUpcomingDeadlines', () => {
  const inTenDays = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const inNinetyDays = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  it('surfaces a deadline inside its reminder window', async () => {
    const env = mockEnv({
      user_sources: [{ topic_key: 'gst' }],
      content_items: [],
      deadlines_calendar: [
        { id: 'dl-01', title: 'GSTR-3B filing', category: 'gst', recurrence_rule: 'monthly, by the 20th', next_due_date: inTenDays, reminder_days_before: 14 },
      ],
    });

    const count = await surfaceUpcomingDeadlines(env, USER);

    expect(count).toBe(1);
    expect(env.inserted[0]).toMatchObject({ type: 'deadline', topic_key: 'gst', source_ref: `dl-01:${inTenDays}` });
  });

  it('skips a deadline outside its reminder window', async () => {
    const env = mockEnv({
      user_sources: [{ topic_key: 'gst' }],
      content_items: [],
      deadlines_calendar: [
        { id: 'dl-01', title: 'GSTR-3B filing', category: 'gst', recurrence_rule: 'monthly, by the 20th', next_due_date: inNinetyDays, reminder_days_before: 7 },
      ],
    });

    expect(await surfaceUpcomingDeadlines(env, USER)).toBe(0);
  });

  it('skips a deadline with a null next_due_date (unset placeholder)', async () => {
    const env = mockEnv({
      user_sources: [{ topic_key: 'gst' }],
      content_items: [],
      deadlines_calendar: [
        { id: 'dl-01', title: 'GSTR-3B filing', category: 'gst', recurrence_rule: 'monthly, by the 20th', next_due_date: null, reminder_days_before: 7 },
      ],
    });

    expect(await surfaceUpcomingDeadlines(env, USER)).toBe(0);
  });

  it('does not re-surface the same due-date instance twice', async () => {
    const env = mockEnv({
      user_sources: [{ topic_key: 'gst' }],
      content_items: [{ source_ref: `dl-01:${inTenDays}` }],
      deadlines_calendar: [
        { id: 'dl-01', title: 'GSTR-3B filing', category: 'gst', recurrence_rule: 'monthly, by the 20th', next_due_date: inTenDays, reminder_days_before: 14 },
      ],
    });

    expect(await surfaceUpcomingDeadlines(env, USER)).toBe(0);
  });

  it('skips a deadline whose category is not among the user\'s enabled topics', async () => {
    const env = mockEnv({
      user_sources: [{ topic_key: 'gst' }],
      content_items: [],
      deadlines_calendar: [
        { id: 'dl-06', title: 'ITR filing', category: 'direct_tax', recurrence_rule: 'annual, 31 July', next_due_date: inTenDays, reminder_days_before: 21 },
      ],
    });

    expect(await surfaceUpcomingDeadlines(env, USER)).toBe(0);
  });
});
