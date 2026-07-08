# Session handoff — 2026-07-08

Read this first, then `PRD.md` for full spec/decisions. This file is a scratch handoff note,
not a permanent doc — fold anything still relevant into `PRD.md` and delete this once stale.

## What's done

Backend is now: auth, voice profile, BYOK keys, topics/sources (earlier session) **+** the
full content pipeline (this session) — research, draft generation, all checks (SEO/AEO/
plagiarism/ICAI compliance/persona panel), edit, repurpose, approve, image generation with
real logo compositing.

New this session:
- `functions/lib/keys.js`, `llm.js`, `prompts.js`, `search.js`, `research.js`, `checks.js`,
  `generate.js`, `image.js`
- `functions/api/content/{index,run}.js`
- `functions/api/drafts/index.js`, `functions/api/drafts/[id]/{index,edit,repurpose,approve,image}.js`
- `test/checks.test.js`, `test/prompts.test.js` — 17 tests, all passing
- `public/assets/icai-ca-india-logo.png` — copied here (from `assets/icai-logo/official/`) so
  it's servable via Cloudflare Pages' `ASSETS` binding at runtime (Workers can't read the
  filesystem, so the source-of-truth copy in `assets/` doesn't help at request time)
- `package.json` — added `@cf-wasm/photon` (WASM image lib, the one thing that actually does
  raster compositing inside a Worker — no node-canvas here)

Verified by: `npx vitest run` (needs Node 20+ — see gotcha below) and a live smoke test via
`wrangler pages dev` — signup → enable topic → run research → list content → generate draft
(fails cleanly with a 400 when no LLM key is set, as designed) → all `drafts/[id]/*` routes
resolve and 404 cleanly on a missing draft.

## Not done yet — nothing built past the backend content pipeline

- **Frontend**: still just a placeholder `public/index.html`. No React app exists.
- **Admin panel** (§8.11), **daily cron automation** (§8.5), **performance logging UI** (§8.10)
  — all v1.1 per PRD §13 phasing, not started.
- **Headline picker** (§8.9's 5-option scored picker) — image generation currently just uses
  the draft's opening sentence as the headline since there's no frontend to present options
  yet. Noted as a known gap in the image.js route comment, not hidden.

## Open item — decide before doing much more

**Nothing in this project is committed to git.** `/Users/theiphonepandit` itself is a git repo
(one commit, unrelated to this project — looks like `git init` was run from the home directory
at some point). `Downloads/ledgervoice/` has never been added or committed. Two options:
1. Init a clean, standalone git repo scoped to just `Downloads/ledgervoice/` (recommended —
   this is what the PRD assumes: "New, standalone repo," §11).
2. Deliberately use the home-directory repo, but be very careful with `git add` scope given
   how much unrelated personal data lives under `~`.

Don't `git add -A` from the home directory root under any circumstance.

## Gotchas for a fresh session

- **Node version**: the default `node` on PATH is v14.15.3 — too old for `vitest`/wrangler 3.x
  (`??=` syntax error). A working Node 20 exists at
  `/Users/theiphonepandit/.nvm/versions/node/v20.20.2/bin` — prepend that to PATH before
  running `npm test` or `wrangler` commands.
- `.dev.vars` already has a working local `ENCRYPTION_KEY`/`SESSION_COOKIE_SECRET` — don't
  regenerate unless actually rotating.
- Local D1 schema/seed need re-applying after a fresh `.wrangler` state wipe:
  `npm run db:init:local && npm run db:seed:local` (with the Node 20 PATH above).

## Suggested next step

Frontend build (React, per PRD §10) is the natural next move — nothing built so far is
clickable in a browser yet. Alternative: v1.1 items (admin panel, daily cron) if backend
completeness matters more than a demoable UI right now. Ask the user which before starting;
don't assume.
