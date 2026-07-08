// Unified LLM caller — PRD §8.6: "calls the user's configured LLM to draft the base post."
// Abstracts the Claude vs. Gemini API shape difference so every pipeline step (generate,
// edit, repurpose, persona panel) calls one function regardless of which provider the user
// picked (PRD §8.3 — Claude or Gemini, user's choice).
//
// Model IDs are deliberately not hard-coded to a dated snapshot — both vendors move the
// "latest" alias forward, and a self-hosted BYOK tool should track that rather than pin to
// a model that goes stale. A deployer can override either via wrangler.toml [vars] if a
// specific pinned version is ever needed.

import { getUserKey, getActiveLlmProvider } from './keys.js';

const DEFAULT_CLAUDE_MODEL = 'claude-sonnet-5';
const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

export class LlmNotConfiguredError extends Error {
  constructor() {
    super('No LLM provider configured — add a Claude or Gemini key under Settings > API Keys.');
    this.name = 'LlmNotConfiguredError';
  }
}

// generateText(env, userId, { system, prompt, maxTokens, webSearch })
// Returns { text, provider, citations } — citations is [] unless webSearch was used and the
// provider returned grounding sources.
export async function generateText(env, userId, { system, prompt, maxTokens = 2000, webSearch = false }) {
  const provider = await getActiveLlmProvider(env, userId);
  if (!provider) throw new LlmNotConfiguredError();

  const apiKey = await getUserKey(env, userId, provider);
  if (provider === 'llm_claude') return callClaude(env, apiKey, { system, prompt, maxTokens, webSearch });
  return callGemini(env, apiKey, { system, prompt, maxTokens, webSearch });
}

// Convenience wrapper for steps that need structured output (persona panel, headline
// options). Asks the model to return JSON only, then parses defensively since even
// instructed models occasionally wrap output in prose or a markdown fence.
export async function generateJson(env, userId, { system, prompt, maxTokens = 2000 }) {
  const jsonSystem = `${system}\n\nRespond with ONLY valid JSON — no markdown fences, no commentary before or after.`;
  const { text, provider } = await generateText(env, userId, { system: jsonSystem, prompt, maxTokens });
  return { data: extractJson(text), provider };
}

function extractJson(text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.search(/[{[]/);
  if (start === -1) throw new Error(`Model response did not contain JSON: ${text.slice(0, 200)}`);
  try {
    return JSON.parse(candidate.slice(start));
  } catch (err) {
    throw new Error(`Failed to parse JSON from model response: ${err.message}`);
  }
}

/* ── Claude (Anthropic Messages API) ─────────────────────────────────── */

async function callClaude(env, apiKey, { system, prompt, maxTokens, webSearch }) {
  const body = {
    model: env.LLM_MODEL_CLAUDE || DEFAULT_CLAUDE_MODEL,
    max_tokens: maxTokens,
    system,
    messages: [{ role: 'user', content: prompt }],
  };
  if (webSearch) {
    body.tools = [{ type: 'web_search_20250305', name: 'web_search' }];
  }

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) throw new Error(`Claude API error ${res.status}: ${await res.text()}`);
  const data = await res.json();

  const textBlocks = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text);
  const citations = (data.content || [])
    .filter((b) => b.type === 'web_search_tool_result')
    .flatMap((b) => (Array.isArray(b.content) ? b.content.map((c) => c.url).filter(Boolean) : []));

  return { text: textBlocks.join('\n'), provider: 'llm_claude', citations };
}

/* ── Gemini (Generative Language API) ────────────────────────────────── */

async function callGemini(env, apiKey, { system, prompt, maxTokens, webSearch }) {
  const model = env.LLM_MODEL_GEMINI || DEFAULT_GEMINI_MODEL;
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { maxOutputTokens: maxTokens },
  };
  if (webSearch) {
    body.tools = [{ google_search: {} }];
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
  );

  if (!res.ok) throw new Error(`Gemini API error ${res.status}: ${await res.text()}`);
  const data = await res.json();

  const candidate = data.candidates?.[0];
  const text = (candidate?.content?.parts || []).map((p) => p.text || '').join('\n');
  const citations = (candidate?.groundingMetadata?.groundingChunks || [])
    .map((c) => c.web?.uri)
    .filter(Boolean);

  return { text, provider: 'llm_gemini', citations };
}
