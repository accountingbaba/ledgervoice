// The research step itself — PRD §8.5, §7.2/§7.3 (daily cron and "Run Now" both call this;
// the cron trigger ships in v1.1 per PRD §13, but this is written so that handler can just
// loop over active users and call runResearchForUser(env, user) per user with isolated
// per-user error handling, as required by §8.5).

import { researchNews } from './search.js';

const DEADLINE_LOOKAHEAD_BUFFER_DAYS = 60; // don't bother scanning deadlines further out than this

export async function runResearchForUser(env, user) {
  const [newsCount, conceptCount, deadlineCount] = await Promise.all([
    surfaceNews(env, user),
    surfaceNextConcept(env, user),
    surfaceUpcomingDeadlines(env, user),
  ]);
  return { news_surfaced: newsCount, concepts_surfaced: conceptCount, deadlines_surfaced: deadlineCount };
}

async function surfaceNews(env, user) {
  const sources = await env.DB.prepare(
    'SELECT DISTINCT topic_key, url FROM user_sources WHERE user_id = ? AND enabled = 1'
  ).bind(user.id).all();
  if (!sources.results.length) return 0;

  const topicKeys = [...new Set(sources.results.map((s) => s.topic_key).filter(Boolean))];
  const domains = [...new Set(sources.results.map((s) => s.url))];
  const domainToTopic = Object.fromEntries(sources.results.map((s) => [s.url, s.topic_key]));

  const topicRows = topicKeys.length
    ? await env.DB.prepare(`SELECT key, label FROM topics WHERE key IN (${topicKeys.map(() => '?').join(',')})`).bind(...topicKeys).all()
    : { results: [] };
  const topicLabels = topicRows.results.map((t) => t.label);
  if (!topicLabels.length) return 0;

  let results;
  try {
    results = await researchNews(env, user, { topicLabels, domains });
  } catch {
    return 0; // isolated per-user failure (PRD §8.5) — bad/missing key, provider outage, etc.
  }

  const existingUrls = await alreadySeenUrls(env, user.id);
  let inserted = 0;
  for (const item of results) {
    if (!item.url || existingUrls.has(item.url)) continue;
    existingUrls.add(item.url);
    const hostname = safeHostname(item.url);
    const topicKey = domainToTopic[hostname] || null;
    await env.DB.prepare(
      `INSERT INTO content_items (id, user_id, type, topic_key, source_ref, label, summary, status)
       VALUES (?, ?, 'news', ?, ?, ?, ?, 'new')`
    ).bind(crypto.randomUUID(), user.id, topicKey, item.url, item.title || item.url, item.summary || '').run();
    inserted++;
  }
  return inserted;
}

async function alreadySeenUrls(env, userId) {
  const [items, exclusions] = await Promise.all([
    env.DB.prepare("SELECT source_ref FROM content_items WHERE user_id = ? AND type = 'news'").bind(userId).all(),
    env.DB.prepare("SELECT value FROM exclusions WHERE user_id = ? AND type = 'source_url'").bind(userId).all(),
  ]);
  return new Set([...items.results.map((r) => r.source_ref), ...exclusions.results.map((r) => r.value)]);
}

function safeHostname(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

// One concept per enabled topic, picking the first one not already surfaced/excluded — PRD
// §6: "a static, admin-curated seed list... not invented on the fly," rotated per user.
export async function surfaceNextConcept(env, user) {
  const topics = await env.DB.prepare(
    'SELECT DISTINCT topic_key FROM user_sources WHERE user_id = ? AND enabled = 1 AND topic_key IS NOT NULL'
  ).bind(user.id).all();
  if (!topics.results.length) return 0;

  const excluded = await env.DB.prepare(
    "SELECT value FROM exclusions WHERE user_id = ? AND type = 'concept_id'"
  ).bind(user.id).all();
  const excludedIds = new Set(excluded.results.map((r) => r.value));

  const alreadySurfaced = await env.DB.prepare(
    "SELECT source_ref FROM content_items WHERE user_id = ? AND type = 'concept' AND status != 'dismissed'"
  ).bind(user.id).all();
  const surfacedIds = new Set(alreadySurfaced.results.map((r) => r.source_ref));

  let inserted = 0;
  for (const { topic_key } of topics.results) {
    const concepts = await env.DB.prepare('SELECT id, title, prompt_seed FROM concepts WHERE topic_key = ?')
      .bind(topic_key).all();
    const next = concepts.results.find((c) => !excludedIds.has(c.id) && !surfacedIds.has(c.id));
    if (!next) continue;
    await env.DB.prepare(
      `INSERT INTO content_items (id, user_id, type, topic_key, source_ref, label, summary, status)
       VALUES (?, ?, 'concept', ?, ?, ?, ?, 'new')`
    ).bind(crypto.randomUUID(), user.id, topic_key, next.id, next.title, next.prompt_seed).run();
    inserted++;
  }
  return inserted;
}

// Deadlines within their configured reminder window — PRD §8.12. Seed data ships with
// next_due_date = NULL (placeholder, PRD §12 item 5) so those are silently skipped until an
// admin fills in real dates via the admin deadline-calendar editor (§8.11).
export async function surfaceUpcomingDeadlines(env, user) {
  const topics = await env.DB.prepare(
    'SELECT DISTINCT topic_key FROM user_sources WHERE user_id = ? AND enabled = 1 AND topic_key IS NOT NULL'
  ).bind(user.id).all();
  const enabledTopics = new Set(topics.results.map((t) => t.topic_key));
  if (!enabledTopics.size) return 0;

  const deadlines = await env.DB.prepare(
    'SELECT * FROM deadlines_calendar WHERE next_due_date IS NOT NULL'
  ).all();

  const alreadySurfaced = await env.DB.prepare(
    "SELECT source_ref FROM content_items WHERE user_id = ? AND type = 'deadline'"
  ).bind(user.id).all();
  const surfacedRefs = new Set(alreadySurfaced.results.map((r) => r.source_ref));

  const now = new Date();
  let inserted = 0;
  for (const d of deadlines.results) {
    if (!enabledTopics.has(d.category)) continue;
    const due = new Date(d.next_due_date);
    if (Number.isNaN(due.getTime())) continue;
    const daysUntil = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
    if (daysUntil < 0 || daysUntil > Math.min(d.reminder_days_before, DEADLINE_LOOKAHEAD_BUFFER_DAYS)) continue;

    const ref = `${d.id}:${d.next_due_date}`;
    if (surfacedRefs.has(ref)) continue;

    await env.DB.prepare(
      `INSERT INTO content_items (id, user_id, type, topic_key, source_ref, label, summary, status)
       VALUES (?, ?, 'deadline', ?, ?, ?, ?, 'new')`
    ).bind(
      crypto.randomUUID(), user.id, d.category, ref, d.title,
      `Due ${d.next_due_date} (${d.recurrence_rule})`
    ).run();
    inserted++;
  }
  return inserted;
}
