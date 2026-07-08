// BYOK provider catalogue — PRD §8.3.
//
// 'user'-scoped keys belong to one user (api_keys.user_id = that user's id).
// 'instance'-scoped keys are shared instance-wide config (api_keys.user_id IS NULL) — only
// an admin may set/remove these, since they affect every user on the instance (e.g. the
// email-sending key used for password-reset links).

export const PROVIDERS = {
  llm_claude: { scope: 'user', kind: 'llm' },
  llm_gemini: { scope: 'user', kind: 'llm' },
  search_tavily: { scope: 'user', kind: 'search' },
  image_gemini: { scope: 'user', kind: 'image' },
  email_resend: { scope: 'instance', kind: 'email' },
  email_brevo: { scope: 'instance', kind: 'email' },
};

export function isValidProvider(name) {
  return Object.prototype.hasOwnProperty.call(PROVIDERS, name);
}

export function providerScope(name) {
  return PROVIDERS[name]?.scope;
}

// PRD §8.3: Claude has no image-generation API, so a user on Claude needs a separate
// image-capable key (image_gemini) before the image-generation feature can work. A user on
// Gemini can reuse llm_gemini for both. Used by the settings screen (to warn) and by the
// generation pipeline (task #8/#9, to fail clearly instead of silently).
export async function checkImageCapability(env, userId) {
  const rows = await env.DB.prepare(
    `SELECT provider FROM api_keys WHERE user_id = ? AND provider IN ('llm_claude', 'llm_gemini', 'image_gemini')`
  ).bind(userId).all();

  const configured = new Set(rows.results.map((r) => r.provider));
  const llmProvider = configured.has('llm_gemini') ? 'llm_gemini' : configured.has('llm_claude') ? 'llm_claude' : null;

  if (!llmProvider) return { ok: false, reason: 'No LLM provider configured yet.' };
  if (llmProvider === 'llm_gemini') return { ok: true };
  if (configured.has('image_gemini')) return { ok: true };
  return {
    ok: false,
    reason: 'Your LLM provider (Claude) has no image-generation API — add a separate image_gemini key to use image generation.',
  };
}
