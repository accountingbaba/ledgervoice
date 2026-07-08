# ICAI "CA India" logo asset — official artwork + usage policy received

**Status: both outstanding items from earlier are now resolved.**

## What's here

- `official/` — the official artwork (PNG with genuine alpha transparency, verified: alpha
  channel ranges 0-255; plus AI/EPS/vector-PDF masters) and the original usage guideline PDF,
  sourced directly from Ketul via ICAI's official download (2026-07-07). No AI-generated or
  approximated recreation — these are the real files.
- `usage-spec.md` — the extracted usage rules (colours, construction, hard do/don't rules) in
  a form the image-generation code can actually reference, with citations back to the source PDF.

## Decisions on record

**2026-07-07 — scope:** this asset ships as an **opt-in** feature in the LedgerVoice repo, not a
bundled default applied to every user. Before a user can select the ICAI logo for their generated
images, the app shows an explicit **"I hold a valid Certificate of Practice" self-certification
checkbox** — a real gating feature (see PRD §8.2), not just a disclaimer.

**2026-07-07 — design fix required before wiring this in:** the usage guideline explicitly
prohibits placing the logo on anything other than its native white background (recolouring,
rotating, cropping, shrinking, or distorting are also barred). The image-generation feature's
original design — compositing logos directly onto a dark gradient background — is **not**
compliant for this specific asset. Fix: render the ICAI logo inside its own white card/badge area
within the generated image, never blended transparently onto the dark background. A user's own
uploaded logo is unaffected by this and keeps the original flexible treatment. See
`usage-spec.md` for the full writeup — this is now tracked as an implementation requirement for
task #9 (repurposing + image generation), not an open PRD question.

**No numeric minimum size / clear space was specified** in the official guideline (unlike some
brand books) — the operative constraints are no-distortion/no-crop/no-recolour/white-background-only,
not a px/mm spec. A sensible legibility-floor default is used where the guideline is silent.
