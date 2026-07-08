// Shared BYOK key resolution — decrypts a user's stored key for a given provider.
// Used by llm.js, search.js, image.js so each pipeline step can fetch what it needs
// without duplicating the D1 lookup + decryptSecret call (PRD §8.3).

import { decryptSecret } from './crypto.js';

// Returns the decrypted plaintext key, or null if the user hasn't configured that provider.
export async function getUserKey(env, userId, provider) {
  const row = await env.DB.prepare(
    'SELECT encrypted_value, iv FROM api_keys WHERE user_id = ? AND provider = ?'
  ).bind(userId, provider).first();
  if (!row) return null;
  return decryptSecret(row.encrypted_value, row.iv, env.ENCRYPTION_KEY);
}

// Resolves which LLM provider a user has configured — 'llm_gemini' takes precedence if both
// are somehow set, matching the same precedence used in providers.js checkImageCapability.
export async function getActiveLlmProvider(env, userId) {
  const rows = await env.DB.prepare(
    `SELECT provider FROM api_keys WHERE user_id = ? AND provider IN ('llm_claude', 'llm_gemini')`
  ).bind(userId).all();
  const configured = new Set(rows.results.map((r) => r.provider));
  if (configured.has('llm_gemini')) return 'llm_gemini';
  if (configured.has('llm_claude')) return 'llm_claude';
  return null;
}
