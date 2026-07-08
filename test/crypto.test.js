import { describe, it, expect } from 'vitest';
import {
  hashPassword,
  verifyPassword,
  encryptSecret,
  decryptSecret,
  maskSecret,
  generateOpaqueToken,
} from '../functions/lib/crypto.js';

describe('hashPassword / verifyPassword', () => {
  it('round-trips: verifies the same password against its own hash', async () => {
    const { hash, salt } = await hashPassword('correct horse battery staple');
    expect(await verifyPassword('correct horse battery staple', hash, salt)).toBe(true);
  });

  it('rejects a wrong password', async () => {
    const { hash, salt } = await hashPassword('correct horse battery staple');
    expect(await verifyPassword('wrong password', hash, salt)).toBe(false);
  });

  it('produces a different salt (and hash) for the same password each time', async () => {
    const a = await hashPassword('same password');
    const b = await hashPassword('same password');
    expect(a.salt).not.toBe(b.salt);
    expect(a.hash).not.toBe(b.hash);
  });
});

describe('encryptSecret / decryptSecret', () => {
  const key = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='; // 32 zero bytes, base64

  it('round-trips plaintext through encrypt then decrypt', async () => {
    const { ciphertext, iv } = await encryptSecret('sk-super-secret-value', key);
    expect(await decryptSecret(ciphertext, iv, key)).toBe('sk-super-secret-value');
  });

  it('fails to decrypt with the wrong key', async () => {
    const otherKey = 'AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE=';
    const { ciphertext, iv } = await encryptSecret('sk-super-secret-value', key);
    await expect(decryptSecret(ciphertext, iv, otherKey)).rejects.toThrow();
  });

  it('rejects an ENCRYPTION_KEY that does not decode to 32 bytes', async () => {
    await expect(encryptSecret('anything', 'dG9vc2hvcnQ=')).rejects.toThrow(/32 bytes/);
  });
});

describe('maskSecret', () => {
  it('shows only the last 4 characters', () => {
    expect(maskSecret('sk-abcdefgh1234')).toBe('****1234');
  });

  it('masks very short or empty values entirely', () => {
    expect(maskSecret('abc')).toBe('****');
    expect(maskSecret('')).toBe('****');
    expect(maskSecret(null)).toBe('****');
  });
});

describe('generateOpaqueToken', () => {
  it('generates URL/cookie-safe tokens with no +, /, or = characters', () => {
    const token = generateOpaqueToken();
    expect(token).not.toMatch(/[+/=]/);
  });

  it('generates distinct tokens on each call', () => {
    const a = generateOpaqueToken();
    const b = generateOpaqueToken();
    expect(a).not.toBe(b);
  });
});
