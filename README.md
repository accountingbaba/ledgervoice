# LedgerVoice

Self-hosted, open-source content marketing copilot for Chartered Accountants, with built-in
ICAI compliance checks. Each CA/firm deploys their own instance — there is no centrally-hosted
version. Every AI/search/email provider key is bring-your-own (BYOK): running an instance costs
Ketul nothing, and costs the deployer only whatever they use of their own provider accounts
(all of which have free tiers suitable for individual/small-firm usage).

See `PRD.md` for the full product spec and design decisions.

## Requirements

- A Cloudflare account (Pages, Workers, D1, and R2 — all free tier is sufficient at the
  expected scale of an individual CA or small firm).
- Node.js 20+ and `npm`. (If your system's default `node` is older — check with `node -v` — use
  [nvm](https://github.com/nvm-sh/nvm) to install and switch to Node 20 before running any
  command below; `wrangler`/`vitest` will fail on anything older.)
- The [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/) (installed as a dev
  dependency — `npx wrangler` works without a separate global install).

## First-time deploy

1. **Clone and install**
   ```
   git clone <this-repo-url>
   cd ledgervoice
   npm install
   ```

2. **Log in to Cloudflare**
   ```
   npx wrangler login
   ```

3. **Create the D1 database**
   ```
   npx wrangler d1 create ledgervoice-db
   ```
   Copy the `database_id` this prints into **both** `wrangler.toml` and `wrangler.cron.toml`
   (replacing `REPLACE_WITH_YOUR_D1_DATABASE_ID` in each) — they must point at the same database.

4. **Create the R2 bucket**
   ```
   npx wrangler r2 bucket create ledgervoice-assets
   ```
   (Only needed on the main `wrangler.toml` — the cron worker doesn't touch R2.)

5. **Set the two instance-wide secrets** (used on the main Pages project):
   ```
   openssl rand -base64 32   # run twice, once per secret below
   npx wrangler secret put ENCRYPTION_KEY
   npx wrangler secret put SESSION_COOKIE_SECRET
   ```
   `ENCRYPTION_KEY` encrypts every user's BYOK provider keys at rest — **losing or rotating it
   without re-encrypting existing rows makes previously-saved keys unreadable.** Store it
   somewhere durable outside of Cloudflare (e.g. a password manager) before moving on.

   All AI/search/email provider keys (Claude, Gemini, Tavily, Resend, Brevo, etc.) are BYOK —
   each signed-up user enters their own under Settings → API Keys after signup. None of those
   are instance-level secrets.

6. **Initialize and seed the database**
   ```
   npm run db:init
   npm run db:seed
   ```
   `db:seed` loads the starter topic/source catalogue, the ICAI compliance ruleset, a concept
   list, and the statutory deadline calendar. The deadline calendar's `next_due_date` values
   drift out of date over time by design (it's a static, editable table, not a live feed —
   PRD §8.12) — the first admin should review and correct them under **Admin → Deadline
   Calendar** after deploying, and periodically afterward as each date passes.

7. **Build and deploy the frontend + backend**
   ```
   npm run deploy
   ```
   This builds the Vite frontend and deploys it (with the `functions/` backend) as a Cloudflare
   Pages project. **The first person to sign up on a fresh instance automatically becomes the
   admin** (schema.sql: `role` defaults based on whether any user rows exist yet) — sign up
   immediately after your first deploy, before sharing the URL with anyone else.

8. **(Optional) Deploy the daily automation cron worker**

   Cloudflare Pages Functions don't support Cron Triggers, so the daily research run is a
   second, separate Worker that shares the same D1 database:
   ```
   npx wrangler secret put ENCRYPTION_KEY --config wrangler.cron.toml   # same value as step 5
   npm run cron:deploy
   ```
   Without this step, LedgerVoice still works fully via the manual "Run Now" button on the
   Dashboard — the cron worker only adds the automatic daily surfacing.

9. **(Optional) Enable the ICAI official logo option**

   One image-generation logo choice is ICAI's official "CA India" mark (opt-in, gated behind a
   Certificate of Practice self-certification checkbox — see `assets/icai-logo/usage-spec.md`
   for the usage rules this must follow). ICAI's master artwork files aren't redistributed in
   this repo — download them yourself from ICAI's official channels and place them at:
   - `assets/icai-logo/official/` — the vector/master files, for reference
   - `public/assets/icai-ca-india-logo.png` — the PNG actually composited into generated images

   Without this step, that logo option simply falls back to no logo — every other logo_choice
   (a user's own uploaded logo, or none) works with no setup.

## Local development

1. Copy `.dev.vars.example` to `.dev.vars` and fill in two locally-generated secrets (same
   `openssl rand -base64 32` command as above). `.dev.vars` is gitignored — never commit it.
2. Initialize and seed a **local** D1 instance:
   ```
   npm run db:init:local
   npm run db:seed:local
   ```
3. Run both dev processes (two separate terminals, or use `.claude/launch.json` if you're using
   Claude Code):
   ```
   npm run pages:dev   # backend, port 8788 — do NOT pass --d1/--r2 flags, see wrangler.toml
   npm run dev          # frontend, port 5173, proxies /api to the backend above
   ```
4. To test the cron worker locally without waiting for a real schedule:
   ```
   npm run cron:dev
   curl "http://localhost:8788/__scheduled?cron=0+3+*+*+*"
   ```
   (adjust the port to whatever `cron:dev` prints).

## Backups

D1 has no built-in backup/restore system for a self-hosted instance. Export a full snapshot
periodically (e.g. via a personal cron job, or manually before any risky change):
```
npx wrangler d1 export ledgervoice-db --output=backup-$(date +%Y%m%d).sql
```
Keep these snapshots somewhere outside of Cloudflare. There is currently no automated backup
schedule built into the project itself — this is a manual operational step for the deployer.

## Schema changes

`schema/schema.sql` is the original v1 schema and should not be edited directly once an instance
is running real data. Any future schema change ships as a new, numbered file under `migrations/`
(e.g. `migrations/0001_add_foo_column.sql`) containing only the incremental `ALTER
TABLE`/`CREATE TABLE` statements needed, applied with:
```
npx wrangler d1 execute ledgervoice-db --file=./migrations/0001_add_foo_column.sql
```
This lets a self-hoster pulling updates from GitHub apply changes safely without wiping or
corrupting their existing data.

## Testing

```
npm test
```
Runs the automated test suite (Vitest) covering the compliance checks, prompt resolution, and
research/content-surfacing logic.

## License

MIT.
