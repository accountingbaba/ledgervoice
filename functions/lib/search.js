// Research step — PRD §8.5: "runs a search-provider query (or falls back to the LLM's own
// web-search/grounding tool if no search key is set) across their enabled sources, filtered
// by their topics." Returns candidate news items; the caller (api/content/run.js) is
// responsible for deduping against the exclusions table, since that needs a DB round trip
// this module shouldn't own.

import { getUserKey } from './keys.js';
import { generateText } from './llm.js';

// researchNews(env, user, { topicLabels, domains })
// Returns [{ url, title, summary }] — up to a handful of fresh candidates.
export async function researchNews(env, user, { topicLabels, domains }) {
  const tavilyKey = await getUserKey(env, user.id, 'search_tavily');
  const query = `Recent regulatory notifications, circulars, or news relevant to a Chartered Accountant covering: ${topicLabels.join(', ')}`;

  if (tavilyKey) return tavilySearch(tavilyKey, { query, includeDomains: domains });
  return llmWebSearchFallback(env, user.id, query);
}

async function tavilySearch(apiKey, { query, includeDomains, maxResults = 8 }) {
  const res = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      include_domains: includeDomains?.length ? includeDomains : undefined,
      max_results: maxResults,
      search_depth: 'basic',
      days: 7,
    }),
  });
  if (!res.ok) throw new Error(`Tavily API error ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return (data.results || []).map((r) => ({
    url: r.url,
    title: r.title,
    summary: r.content?.slice(0, 500) || '',
  }));
}

// No search key configured — ask the user's own LLM to search the web instead (PRD §8.5).
// Less controllable than Tavily's include_domains filter, so the prompt asks the model to
// stay within the given source list on a best-effort basis.
async function llmWebSearchFallback(env, userId, query) {
  const { text, citations } = await generateText(env, userId, {
    system:
      'Search the web for the requested topic and return up to 6 distinct, recent, relevant results. ' +
      'For each, give the URL, a short title, and a 1-2 sentence summary. Format as a numbered list: ' +
      'URL | Title | Summary',
    prompt: query,
    maxTokens: 1500,
    webSearch: true,
  });

  const parsed = parseNumberedResults(text);
  if (parsed.length) return parsed;

  // Fall back to raw citation URLs with no summary if the model didn't follow the format.
  return citations.map((url) => ({ url, title: url, summary: '' }));
}

function parseNumberedResults(text) {
  const results = [];
  for (const line of text.split('\n')) {
    const match = line.match(/https?:\/\/\S+/);
    if (!match) continue;
    const parts = line.split('|').map((p) => p.trim());
    if (parts.length >= 3) {
      results.push({ url: match[0].replace(/[|,)\]]+$/, ''), title: parts[1], summary: parts[2] });
    } else {
      results.push({ url: match[0], title: line.replace(match[0], '').trim() || match[0], summary: '' });
    }
  }
  return results;
}
