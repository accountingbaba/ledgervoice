// Crypto helpers — PRD §8.1 (password hashing) and §8.3 (BYOK key encryption)
//
// Deliberately uses only the Web Crypto API (globalThis.crypto.subtle), which runs
// natively in Cloudflare Workers, in Node (18+) for tests, and in browsers. The standard
// `bcrypt`/`argon2` npm packages need native bindings Workers doesn't support — see
// PRD §8.1 and §10 for why PBKDF2 was chosen instead.

const PBKDF2_ITERATIONS = 210_000; // OWASP 2023+ minimum recommendation for PBKDF2-SHA256
const PBKDF2_HASH_BITS = 256;
const AES_KEY_BITS = 256;

function toBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function fromBase64(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/* ── Password hashing (PRD §8.1) ─────────────────────────────────────── */

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hashBytes = await pbkdf2(password, salt);
  return { hash: toBase64(hashBytes), salt: toBase64(salt) };
}

export async function verifyPassword(password, storedHashB64, storedSaltB64) {
  const salt = fromBase64(storedSaltB64);
  const hashBytes = await pbkdf2(password, salt);
  const computed = toBase64(hashBytes);
  return timingSafeEqual(computed, storedHashB64);
}

async function pbkdf2(password, saltBytes) {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    PBKDF2_HASH_BITS
  );
  return new Uint8Array(derived);
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/* ── BYOK API key encryption (PRD §8.3) ──────────────────────────────── */
//
// `encryptionKeyB64` is the instance-wide ENCRYPTION_KEY secret (base64, 32 random bytes,
// generated once via `openssl rand -base64 32` at deploy time — see .dev.vars.example).
// If this secret is ever rotated without re-encrypting existing rows, previously saved
// keys become unreadable — documented in wrangler.toml and the README.

export async function encryptSecret(plaintext, encryptionKeyB64) {
  const key = await importAesKey(encryptionKeyB64);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(plaintext)
  );
  return { ciphertext: toBase64(new Uint8Array(ciphertext)), iv: toBase64(iv) };
}

export async function decryptSecret(ciphertextB64, ivB64, encryptionKeyB64) {
  const key = await importAesKey(encryptionKeyB64);
  const iv = fromBase64(ivB64);
  const ciphertext = fromBase64(ciphertextB64);
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
  return new TextDecoder().decode(plaintext);
}

async function importAesKey(encryptionKeyB64) {
  const rawKey = fromBase64(encryptionKeyB64);
  if (rawKey.length !== AES_KEY_BITS / 8) {
    throw new Error(
      `ENCRYPTION_KEY must decode to exactly ${AES_KEY_BITS / 8} bytes — generate with: openssl rand -base64 32`
    );
  }
  return crypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

/* ── Masking for display (PRD §8.3 — never return plaintext after saving) ─ */

export function maskSecret(plaintext) {
  if (!plaintext || plaintext.length < 4) return '****';
  return `****${plaintext.slice(-4)}`;
}

/* ── Opaque session tokens (PRD §8.1) ────────────────────────────────── */

export function generateOpaqueToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return toBase64(bytes).replace(/[+/=]/g, ''); // URL/cookie-safe
}
