# Session handoff — 2026-07-08 (frontend session)

Read this first, then `PRD.md` for full spec/decisions. This file is a scratch handoff note,
not a permanent doc — fold anything still relevant into `PRD.md` and delete this once stale.

## What's done

Backend (from the prior session, unchanged): auth, voice profile, BYOK keys, topics/sources,
full content pipeline (research, generate, all checks, edit, repurpose, approve, image
generation with logo compositing).

**New this session: the full v1 MVP React frontend**, built against the actual verified API
contracts (not the PRD's paraphrase — every route handler was read directly).

- `index.html` (moved to repo root, Vite convention) + `vite.config.js` (dev server proxies
  `/api` → `http://localhost:8788`, so the app always calls relative `/api/...` in both dev and
  prod)
- `src/api/*.js` — thin fetch wrappers per resource, built on `src/api/client.js` (handles the
  `x-lv-request` CSRF header on mutating requests, `credentials: 'include'`, error
  normalization)
- `src/context/AuthContext.jsx`, `OnboardingContext.jsx` — session state (from
  `GET /api/auth/session`, since the session cookie is httpOnly) and derived onboarding
  completion (no `onboarding_complete` flag exists in the schema — computed from
  profile.name / an LLM key / an enabled topic)
- `src/hooks/useDraft.js` — single source of truth for the Draft Workspace; every mutating
  draft endpoint returns the full updated draft, so this just replaces local state from each
  response. No global state library used anywhere.
- Full screen set: Login/Signup/Forgot/Reset password, 3-step Onboarding wizard
  (Profile → API Keys → Topics), Dashboard (Run Now, content items by type, API key
  checklist), Draft Workspace (scores, ICAI compliance notes, persona panel, edit box,
  repurpose + channel tabs with push/pull advisories, image generation), History (filterable),
  Settings (Profile incl. COP-gated ICAI logo selector + logo upload, API Keys incl.
  admin-gated instance-level email providers, Topics & Sources with full source management)
- `src/styles/{tokens,base,components,pages}.css` — hand-written CSS, navy/slate design system,
  no new npm dependencies (no Tailwind)

**Deliberately not built** (no backing API exists yet — confirmed empty route directories):
Admin panel, Settings → Prompts (advanced), Performance Log. These are v1.1 per PRD §13.

## Verified by

- `npx vitest run` — all 17 backend tests still pass (no backend files touched).
- Full manual browser smoke test via `wrangler pages dev` (port 8788) + `vite dev` (port 5173,
  proxying `/api`): signup → onboarding all 3 steps (profile save, key save, topic enable, all
  persisted and reflected on reload) → dashboard (Run Now surfaced a real seeded concept item,
  API key checklist correct) → generate-draft error path (fake Claude key → 502 surfaced
  verbatim in the UI, as designed) → history empty state → Settings Profile (COP checkbox
  correctly gates the ICAI-logo select option) → Settings API Keys (masked last4 display fixed
  — see gotcha below — admin-gating on email providers confirmed for a non-admin test user) →
  Settings Topics & Sources (enable topic, source list with disable/add) → logout → login →
  redirected back to the exact page that required auth (deep-link redirect via
  `location.state.from`).
- Did **not** get to exercise a real generate → edit → repurpose → approve → image cycle with
  actual content, since no real LLM/search/image keys were available in this environment — only
  the error path (bad key) was exercised. The 404/"not found" state for a bogus draft ID was
  verified. Worth a real end-to-end pass once a real Claude/Gemini key is available.
- Mobile viewport (375×812) checked for Settings and Dashboard — no horizontal overflow, nav
  and forms reflow correctly.

## Open item — nothing committed to git yet this session

The backend was committed as the initial commit in a fresh standalone repo (`git init` in
`Downloads/ledgervoice/`, decided over reusing the `~` home-directory repo). **The frontend
work in this session has not been committed** — only stage/commit it when asked.

## Gotchas for a fresh session

- Same Node version gotcha as before: default `node` on PATH is v14.15.3, too old for
  `vitest`/`wrangler`. Node 20 lives at
  `/Users/theiphonepandit/.nvm/versions/node/v20.20.2/bin` — prepend to PATH.
- Dev workflow is now **two processes**: `wrangler pages dev public` (backend, port 8788) and
  `vite dev` (frontend, port 5173) — `.claude/launch.json` has both configured (`backend` /
  `frontend`) with the Node 20 PATH baked into the launch command, since the standard
  `runtimeExecutable: npm` form doesn't inherit the right Node version in this environment
  (spawns via system node regardless) — routed through `/bin/bash -c "export PATH=...; exec
  npm run ..."` instead.
- `functions/api/keys/index.js`'s `last4` field already comes back as `"****xxxx"` from the
  backend (see `maskSecret()` in `functions/lib/crypto.js`) — don't re-prefix it with `····` in
  the frontend, that was a real bug caught and fixed during this session's testing
  (`src/components/settings/KeyForm.jsx`).
- Every form input in the frontend needs an explicit `name` prop for the shared
  `Input`/`Select`/`TextArea`/`Checkbox` components to generate a matching `id` (they fall back
  to `id || name` for the label's `htmlFor`) — missed this initially on a few forms, now fixed
  everywhere (verified with a script scanning every JSX tag).

## Suggested next step

Ask the user whether to commit the frontend work, then decide between: a real end-to-end test
with actual LLM/search/image keys, or moving on to v1.1 (admin panel, daily cron automation,
performance logging) now that the demoable v1 MVP is in place.
