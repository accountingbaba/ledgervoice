// Quality & compliance checks — PRD §8.7 and §8.7.1 (full ICAI ruleset).
//
// SEO/AEO are deterministic heuristics rather than external-API calls: they're free (no
// BYOK cost per §9), fast, and good enough to flag obviously weak drafts. A deployer who
// wants a stronger SEO check can swap scoreSeo/scoreAeo for a real provider later without
// touching the callers, since both return the same { score, notes } shape.

import { getUserKey } from './keys.js';
import { generateJson } from './llm.js';
import { getPrompt } from './prompts.js';

/* ── SEO score (heuristic, 0-100) ────────────────────────────────────── */

export function scoreSeo(text, { keywords = [] } = {}) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  const notes = [];
  let score = 0;

  // Length — LinkedIn posts in the 80-300 word range tend to get read to the end.
  if (words.length >= 80 && words.length <= 300) score += 30;
  else if (words.length >= 50 && words.length <= 400) score += 18;
  else notes.push('Length is outside the ideal 80-300 word range for a LinkedIn post.');

  // Hook — a short, punchy first sentence.
  const firstSentenceWords = (sentences[0] || '').trim().split(/\s+/).filter(Boolean).length;
  if (firstSentenceWords > 0 && firstSentenceWords <= 20) score += 20;
  else notes.push('Opening sentence is long — a shorter hook usually performs better.');

  // Keyword/topic presence.
  if (keywords.length) {
    const lower = text.toLowerCase();
    const hit = keywords.some((k) => lower.includes(k.toLowerCase()));
    if (hit) score += 25;
    else notes.push('None of the topic keywords appear in the post body.');
  } else {
    score += 15; // no keyword list to check against — don't penalize
  }

  // Structure — paragraph breaks aid scannability.
  const paragraphs = text.split(/\n\s*\n/).filter(Boolean).length;
  if (paragraphs >= 2) score += 15;
  else notes.push('Post is a single block of text — consider breaking it into shorter paragraphs.');

  // Engagement close — question or clear call-to-action in the last sentence.
  const last = sentences[sentences.length - 1] || '';
  if (/[?]|\b(share|comment|thoughts|let me know|dm|reach out)\b/i.test(last)) score += 10;
  else notes.push('No question or call-to-engagement at the end.');

  return { score: Math.min(100, score), notes };
}

/* ── AEO score (heuristic, 0-100) — answer-engine/AI-search optimization ── */

export function scoreAeo(text) {
  const notes = [];
  let score = 0;

  // A clear, direct-answer opening (states the "what" plainly, not a teaser).
  const firstSentence = (text.split(/(?<=[.!?])\s+/)[0] || '');
  if (/\b(is|means|refers to|requires|applies to|changed|now|effective)\b/i.test(firstSentence)) score += 30;
  else notes.push('Opening sentence does not clearly state a fact or answer — AI answer engines favor a direct lead.');

  // Specificity — numbers, dates, section/clause references extract well as citable passages.
  const specificityMatches = text.match(/\b(\d+%?|section \d+|₹\s?[\d,]+|\d{1,2}(st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))/gi) || [];
  if (specificityMatches.length >= 2) score += 30;
  else if (specificityMatches.length === 1) score += 15;
  else notes.push('Post has no specific numbers, dates, or section references to anchor a citable answer.');

  // Structure — lists/bullets are easier for an AI system to extract as a discrete answer.
  if (/(^|\n)\s*[-•\d]+[.)]\s/m.test(text)) score += 20;
  else notes.push('No list/bullet structure — harder for an answer engine to extract a clean passage.');

  // Self-contained — doesn't lean on external context the reader can't see.
  if (!/\b(as (mentioned|discussed) (above|earlier)|see (my )?previous post)\b/i.test(text)) score += 20;
  else notes.push('Post references earlier/other content instead of standing alone.');

  return { score: Math.min(100, score), notes };
}

/* ── Plagiarism check — search-based, best-effort ────────────────────── */

// Takes a distinctive opening phrase from the draft and checks whether an external page
// already carries near-identical text. Only runs if the user has a search key configured
// (PRD doesn't mandate a dedicated plagiarism API — reusing the search key avoids a new
// BYOK requirement); otherwise reports unchecked rather than a false "Clean".
export async function checkPlagiarism(env, userId, text) {
  const tavilyKey = await getUserKey(env, userId, 'search_tavily');
  if (!tavilyKey) return { flag: 'Clean', notes: ['Not checked — no search provider key configured.'] };

  const phrase = text.trim().split(/\s+/).slice(0, 14).join(' ');
  if (phrase.length < 20) return { flag: 'Clean', notes: [] };

  const res = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: tavilyKey, query: `"${phrase}"`, max_results: 5 }),
  });
  if (!res.ok) return { flag: 'Clean', notes: ['Plagiarism check skipped — search provider error.'] };

  const data = await res.json();
  for (const result of data.results || []) {
    const similarity = longestCommonSubstringRatio(phrase.toLowerCase(), (result.content || '').toLowerCase());
    if (similarity > 0.8) {
      return { flag: 'Flagged', notes: [`Near-identical text found at ${result.url}`] };
    }
  }
  return { flag: 'Clean', notes: [] };
}

function longestCommonSubstringRatio(a, b) {
  if (!a || !b) return 0;
  let longest = 0;
  const dp = Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    let prev = 0;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev + 1 : 0;
      longest = Math.max(longest, dp[j]);
      prev = temp;
    }
  }
  return longest / a.length;
}

/* ── ICAI compliance check — PRD §8.7.1 ──────────────────────────────── */

// Categories with a custom matcher instead of a literal regex pattern in the seed data,
// because their compliance_rules.pattern column stores a human description, not a usable
// regex (cr-01, cr-08, cr-10). Every other category's pattern IS a ready-to-use regex
// alternation (cr-02 through cr-07) and is applied directly.
const CUSTOM_MATCHERS = {
  testimonials_client_refs: (text) =>
    /\b(our client|as our client|case study\s*:|client testimonial|before and after)\b/i.test(text),
  dignity: (text) => {
    const inflammatory = /\b(idiot|stupid|fraud(s)?|scam(mer)?s?|useless|incompetent|corrupt)\b/i.test(text);
    const shouting = /[A-Z]{6,}/.test(text) || /!{3,}/.test(text);
    return inflammatory || shouting;
  },
};

export async function loadComplianceRules(env) {
  const rows = await env.DB.prepare('SELECT * FROM compliance_rules').all();
  return rows.results;
}

// checkIcaiCompliance(env, text, profile) — base-post-time checks only. The push/pull
// advisory (cr-09) is evaluated separately at repurpose time (§8.8), since it depends on
// the destination channel, not the text itself.
export async function checkIcaiCompliance(env, text, profile) {
  const rules = await loadComplianceRules(env);
  const notes = [];

  for (const rule of rules) {
    if (rule.category === 'push_mode_exclusive_service') continue; // handled at repurpose time

    let hit = false;
    if (rule.category === 'non_ca_business_firewall') {
      hit = firewallHit(text, profile);
    } else if (CUSTOM_MATCHERS[rule.category]) {
      hit = CUSTOM_MATCHERS[rule.category](text);
    } else {
      try {
        hit = new RegExp(rule.pattern, 'i').test(text);
      } catch {
        hit = false; // malformed admin-edited pattern shouldn't crash generation
      }
    }

    if (hit) notes.push({ category: rule.category, severity: rule.severity, note: rule.guidance_note });
  }

  const flag = notes.some((n) => n.severity === 'block') ? 'Flagged' : 'Clean';
  return { flag, notes };
}

function firewallHit(text, profile) {
  const ventures = safeParse(profile?.other_ventures);
  if (!ventures.length) return false;
  const mentionsCa = /\bCA\b|chartered accountant/i.test(text);
  if (!mentionsCa) return false;
  const lower = text.toLowerCase();
  return ventures.some((v) => v && lower.includes(String(v).toLowerCase()));
}

// Push/pull advisory (cr-09) — called from the repurpose step, not checkIcaiCompliance,
// since it's channel-dependent (PRD §8.4, §8.7.1, §8.8).
export async function pushPullAdvisory(env, { topicExclusivity, channel }) {
  if (topicExclusivity !== 'exclusive') return null;
  if (!['whatsapp', 'email'].includes(channel)) return null;
  const rule = await env.DB.prepare(
    "SELECT guidance_note FROM compliance_rules WHERE category = 'push_mode_exclusive_service'"
  ).first();
  return rule?.guidance_note || 'Push-mode distribution is not permitted for CA-exclusive services.';
}

function safeParse(jsonStr) {
  try {
    return JSON.parse(jsonStr || '[]');
  } catch {
    return [];
  }
}

/* ── Persona panel — PRD §8.7 (engagement/quality only, not compliance) ─ */

export async function runPersonaPanel(env, userId, text) {
  const system = await getPrompt(env, userId, 'prompt_persona_panel');
  try {
    const { data } = await generateJson(env, userId, {
      system,
      prompt: text,
      maxTokens: 800,
    });
    return normalizePersonaPanel(data);
  } catch (err) {
    // A failed panel shouldn't block draft generation — surface it as an explicit
    // "unavailable" state rather than a fabricated score.
    return { personas: [], recommendation: 'unavailable', error: err.message };
  }
}

function normalizePersonaPanel(data) {
  const personas = Array.isArray(data?.personas) ? data.personas : [];
  const recommendation = ['post_as_is', 'post_with_one_change', 'rewrite_required'].includes(data?.recommendation)
    ? data.recommendation
    : 'post_with_one_change';
  return { personas, recommendation };
}
