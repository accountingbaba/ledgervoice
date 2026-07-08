# ICAI "CA India" logo — usage specification

Extracted from `official/ICAI-CA-India-Logo-Usage-Guidelines-2023.pdf` (ICAI's official
"Guidelines (2023) for using the new CA India logo for CA members," effective 24 November 2023).
This is the source of truth for the rules below — re-check the PDF directly if anything here is ambiguous.

## Files available (in `official/`)

- `CA-India-Logo.png` — raster, RGBA, genuine alpha transparency (verified: alpha channel ranges 0-255, not uniformly opaque)
- `CA-India-Logo.ai` — Adobe Illustrator vector master
- `CA-India-Logo.eps` — EPS vector
- `CA-India-Logo-vector.pdf` — single-page vector PDF
- `ICAI-CA-India-Logo-Usage-Guidelines-2023.pdf` — the original policy document, kept for reference

## Colour palette (exact values from the guideline)

| Colour | Hex | CMYK |
|---|---|---|
| Blue (primary) | `#145886` | C93 M61 Y24 K9 |
| Orange | `#F37920` | C0 M62 Y91 K0 |
| Green | `#55B848` | C67 M0 Y88 K0 |

Blue is the dominant colour of the "CA" wordmark; orange and green form the tricolour tick-mark accent.

## Construction

- Wordmark: "CA" in blue, plus "INDIA" underneath in blue, plus a tricolour (orange/green) upside-down tick-mark accent between the letters.
- The upside-down tick mark specifically references the mark traditionally used by Chartered Accountants.
- Designed on a **white background** — the guideline explicitly shows a red background as an incorrect example ("Do not change background").

## Hard rules (from the guideline's do/don't page)

1. **No alteration of the font** — colour, bold/unbold, size — and no change in spacing or dimensions.
2. **Do not change the design or colours, including the white background.** The logo is designed to sit on white; placing it directly onto a different coloured or dark background is an explicit "don't" example in the guideline.
3. **Do not rotate** — clockwise or anticlockwise, in either direction.
4. **Do not crop.**
5. **Do not shrink, shear, or distort** — the original proportions must be preserved exactly.
6. No numeric minimum-size or clear-space measurement is given in the guideline (unlike some brand books) — the operative rules are the ones above (no distortion, no cropping, no recolouring), not a specific px/mm spec.
7. A one-year transition period (from 24 Nov 2023) was given for replacing existing stationery/signage — already elapsed as of today (2026), not a current constraint.

## Implication for LedgerVoice's image-generation feature (PRD §8.9) — design fix needed

The original image-generation design (inherited from the reference tool) composites logos directly onto a dark charcoal-to-warm-grey gradient background. **That approach is not compliant for this specific logo** — rule 2 above means the CA India logo must be presented on its native white background, not stamped translucently onto a dark image background like a generic watermark.

**Fix:** when a user has the COP self-certification checkbox enabled and selects the ICAI logo, the image-generation step must place it inside its own white card/badge area within the composed image (e.g. a white rounded rectangle in a corner), never directly transparent-blended onto the dark gradient. A user's own uploaded logo isn't bound by this rule and can continue to use the more flexible direct-composite treatment.

## Still not fully resolved

- No official minimum render size is specified — use a reasonable legibility floor (e.g. never render smaller than ~80px tall in a typical 1080px-wide social image) as a sensible default, not a verified ICAI number.
- COP self-certification gating (PRD §8.2) is unaffected by this update and still applies.
