// Image generation + logo compositing — PRD §8.9.
//
// Compositing runs on Photon (WASM, via @cf-wasm/photon), the one edge-compatible raster
// library that actually works inside a Cloudflare Worker — there's no node-canvas here.
//
// Two distinct treatments, per assets/icai-logo/usage-spec.md:
//  - A user's own uploaded logo: direct transparent watermark onto the generated background
//    (the flexible treatment the reference tool used).
//  - The official ICAI logo: MUST render on its own white badge, never blended onto a dark
//    background (the guideline explicitly shows a red/dark background as a "don't" example).
//    Implemented here as padding_uniform(logo, white) to build the badge, then watermarked
//    as an opaque block — not blended — onto the generated image.

import { initPhoton, photonWasmModule, PhotonImage, Rgba, watermark, padding_uniform, resize, SamplingFilter } from '@cf-wasm/photon';
import { getUserKey } from './keys.js';
import { checkImageCapability } from './providers.js';

const DEFAULT_IMAGE_MODEL = 'gemini-2.5-flash-image';
const LOGO_WIDTH_FRACTION = 0.16; // own-logo watermark width, as a fraction of the base image width
const ICAI_BADGE_LOGO_HEIGHT_FRACTION = 0.09; // legibility-floor default per usage-spec.md — no official minimum size is given
const CORNER_MARGIN_FRACTION = 0.03;
const WHITE_PADDING_PX = 18;

let photonReady = null;
function ensurePhoton() {
  if (!photonReady) photonReady = initPhoton(photonWasmModule);
  return photonReady;
}

export class ImageNotConfiguredError extends Error {
  constructor(reason) {
    super(reason);
    this.name = 'ImageNotConfiguredError';
  }
}

// Calls the user's image-capable provider (PRD §8.3 capability check) to produce a base
// image with the headline rendered into it. Returns raw PNG bytes.
export async function generateBaseImage(env, userId, prompt) {
  const capability = await checkImageCapability(env, userId);
  if (!capability.ok) throw new ImageNotConfiguredError(capability.reason);

  const apiKey = (await getUserKey(env, userId, 'image_gemini')) || (await getUserKey(env, userId, 'llm_gemini'));
  const model = env.IMAGE_MODEL_GEMINI || DEFAULT_IMAGE_MODEL;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ['IMAGE'] },
      }),
    }
  );
  if (!res.ok) throw new Error(`Gemini image API error ${res.status}: ${await res.text()}`);

  const data = await res.json();
  const parts = data.candidates?.[0]?.content?.parts || [];
  const imagePart = parts.find((p) => p.inlineData?.data);
  if (!imagePart) throw new Error('Gemini image API returned no image data.');

  return base64ToBytes(imagePart.inlineData.data);
}

// Own-logo treatment: flexible direct-composite, transparent-blended onto the generated
// background (PRD §8.9 — unaffected by the ICAI-specific white-background requirement).
export async function compositeOwnLogo(baseBytes, logoBytes) {
  await ensurePhoton();
  const base = PhotonImage.new_from_byteslice(baseBytes);
  let logo = PhotonImage.new_from_byteslice(logoBytes);

  const targetWidth = Math.round(base.get_width() * LOGO_WIDTH_FRACTION);
  const targetHeight = Math.round((targetWidth / logo.get_width()) * logo.get_height());
  logo = resize(logo, targetWidth, targetHeight, SamplingFilter.Lanczos3);

  const margin = Math.round(base.get_width() * CORNER_MARGIN_FRACTION);
  const x = BigInt(base.get_width() - targetWidth - margin);
  const y = BigInt(base.get_height() - targetHeight - margin);
  watermark(base, logo, x, y);

  return base.get_bytes_jpeg(90);
}

// ICAI logo treatment: render inside its own white card/badge, never direct-blended onto the
// dark background (assets/icai-logo/usage-spec.md — rule 2, the guideline's explicit "don't").
export async function compositeIcaiLogo(baseBytes, logoBytes) {
  await ensurePhoton();
  const base = PhotonImage.new_from_byteslice(baseBytes);
  let logo = PhotonImage.new_from_byteslice(logoBytes);

  const targetHeight = Math.round(base.get_height() * ICAI_BADGE_LOGO_HEIGHT_FRACTION);
  const targetWidth = Math.round((targetHeight / logo.get_height()) * logo.get_width());
  logo = resize(logo, targetWidth, targetHeight, SamplingFilter.Lanczos3);

  // padding_uniform gives the logo its own fully-opaque white card — this is what makes the
  // watermark below an opaque placement rather than a transparent blend onto the dark image.
  const badge = padding_uniform(logo, WHITE_PADDING_PX, new Rgba(255, 255, 255, 255));

  const margin = Math.round(base.get_width() * CORNER_MARGIN_FRACTION);
  const x = BigInt(base.get_width() - badge.get_width() - margin);
  const y = BigInt(base.get_height() - badge.get_height() - margin);
  watermark(base, badge, x, y);

  return base.get_bytes_jpeg(90);
}

function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
