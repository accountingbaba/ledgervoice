# LedgerVoice — Product Requirements Document

**Status:** Draft v6 — official ICAI logo artwork + usage policy received; logo open item fully resolved
**Owner:** Ketul Patel (CA)
**Date:** 2026-07-07
**Revision note:** v2 reviewed the v1 draft as a technical lead would with a backend developer, frontend developer, UI/UX designer, and content writer — see §14 for that findings log. v3 replaces the placeholder ICAI compliance check with a concrete ruleset sourced from Ketul's compliance report (Chartered Accountants Act 1949 Clauses (6)/(7), the 2008 Advertisement Guidelines, the 2020 Website Guidelines, the 2022 ESB Social Media Advisory, and the 13th Edition Code of Ethics effective 1 April 2026) — see §8.7.1 for the ruleset and §15 for sourcing/caveats. v4 records Ketul's decision that the ICAI logo will ship as an opt-in, Certificate-of-Practice-gated asset rather than staying unresolved — see §8.2, §8.9, and §12 item 2. v5 records that a placeholder logo file was received, and that the remaining open items (topic exclusivity, source list, deadline calendar) are accepted as-is for v1, clearing the way to begin implementation. v6 replaces that placeholder with ICAI's actual official artwork (transparent PNG + AI/EPS/vector-PDF masters) and the official 2023 usage guideline — both supplied by Ketul — and corrects a real design conflict it surfaced: the logo must stay on its native white background and must never be recolored, rotated, cropped, shrunk, or distorted, which the original dark-gradient image-compositing design (§8.9) didn't account for. See `assets/icai-logo/usage-spec.md` for the full extracted ruleset.

---

## 1. What this is

LedgerVoice is a free, open-source, self-hosted content marketing tool for Chartered Accountants (and by extension, any professional services practitioner). Each CA deploys their own copy on their own free-tier Cloudflare account. Inside their own instance, they (and any colleagues they invite) configure their expertise, pick topics/sources they care about, and the tool runs a daily automated pipeline that turns fresh regulatory/industry news, evergreen concepts, and statutory deadlines into ready-to-post content — LinkedIn, Instagram, WhatsApp, and email versions — with built-in SEO, AEO, plagiarism, and ICAI-compliance checks so it reads as credible, human, professionally-safe content rather than obvious AI output.

The user brings their own AI/search/email API keys. LedgerVoice itself never costs the deploying CA anything to run, and never costs Ketul anything to distribute — it's just code on GitHub.

## 2. Goals

- Let a CA go from "I want to post about X" to a finished, checked, multi-channel-ready draft in a few clicks, once topics/sources are configured.
- Automate the daily grind of finding relevant news/updates so the CA only has to review and approve, not research from scratch.
- Keep every CA's content sounding like *them* — their name, their specialization, their tone, their firm's logo — not a generic template.
- Bake in a compliance check step so content doesn't inadvertently violate ICAI's advertising/solicitation restrictions (rules to be supplied by Ketul and refined over time).
- Zero cost to run: BYOK for every external API (LLM, search, email, image). Zero cost to distribute: free, MIT-licensed, self-hosted.
- Be genuinely easy for a non-specialist to deploy: clone repo → fill in a few secrets → deploy to Cloudflare.

## 3. Non-goals (v1)

- Not a hosted SaaS Ketul operates or pays for — no central multi-tenant deployment he's responsible for uptime/cost/support on.
- Not an auto-poster — LedgerVoice never posts to LinkedIn/WhatsApp/email on the user's behalf. It produces copy-paste-ready output; the CA publishes it themselves through their own accounts.
- Not a NotebookLM integration — no public API exists for that; dropped from scope (see §11 decision log).
- Not enforcing final legal sign-off — the ICAI compliance check is a best-effort content screen, not a substitute for the CA's own professional judgment. This must be stated explicitly in the UI and README as a liability disclaimer.
- Not responsible for the deploying CA's data-privacy obligations — since each instance is self-hosted, whoever deploys it is the data controller for whatever they store (user PII, drafts, uploaded logos). The README should say this plainly rather than imply Ketul or the tool bears that responsibility.

## 4. Users

- **Primary:** An individual practicing CA (or a small firm's few staff) who wants a personal/firm LinkedIn and social presence but doesn't have time to research and write content daily.
- **Secondary:** Whoever technically deploys the tool for them (could be the same person, could be an IT-savvy colleague or freelancer) — this person needs a straightforward, well-documented setup path.
- Every deployed instance can have multiple signed-up users (e.g. a firm's several partners/staff), each with a fully isolated workspace: own topics, own keys, own drafts, own history. Nobody sees another user's data within the same instance unless they're an admin.
- **Expected scale per instance:** designed for an individual practitioner or a small firm (roughly single digits to low tens of users) — not thousands of unrelated signups on one deployment. This assumption underpins several architecture choices below (see §8.5, §9).

## 5. Core concepts

| Term | Meaning |
|---|---|
| **Workspace** | One signed-up user's isolated set of data: profile, keys, topics, sources, drafts, history. |
| **Source** | A website/domain the daily research step is allowed to pull from (e.g. taxguru.in, incometaxindia.gov.in). |
| **Topic** | A practice-area tag (Direct Tax, GST, Company Law, Audit, RBI/SEBI, etc.) used to filter sources and weight research relevance. |
| **Content item** | One piece of source material (a news article, a concept, or a due date) the pipeline has surfaced for the user to act on. |
| **Draft** | The generated output for one content item: base LinkedIn post + repurposed Instagram/WhatsApp/Email versions + image + all check scores. |
| **Checks** | SEO score, AEO score, plagiarism flag, ICAI compliance flag, virality/persona-panel review — run automatically at generation time. |
| **Session** | An opaque, revocable server-side token identifying a logged-in user — not a self-contained JWT (see §8.1). |

## 6. Content types (all in scope for v1)

1. **Regulatory/news commentary** — the core loop. Daily research surfaces recent notifications, circulars, case law, or industry news matching the user's topics/sources. User picks one; tool drafts the CA's first-person take on it.
2. **Concept explainer** — not tied to daily news. Drawn from a static, admin-curated seed list of tax/compliance concepts grouped by topic (e.g. "Explain Section 43B(h)", "What changed in the new TDS rules") — not invented on the fly by the LLM, so the catalogue stays predictable and admin-controlled. User picks one (or the tool suggests the next unshown item in their specialization); tool drafts an educational post. Good for evergreen content on slow news days.
3. **Deadline/compliance reminders** — auto-drafted reminder posts pulled from a built-in statutory due-date calendar (GST returns, TDS deposits, advance tax, ITR deadlines, ROC/MCA filings). Surfaced automatically N days before each due date.

All three content types run through the same generate → check → repurpose pipeline; they differ only in how the source "content item" is sourced (news search vs. concept list vs. calendar).

## 7. User flows

### 7.1 Onboarding (first login)
1. Sign up with email + password (no verification/approval gate — fully open signup; email verification exists for password-reset purposes, not as a signup gate).
2. Voice/brand profile setup: name, designation, firm name, specialization area(s), tone preference, target audience, and an optional logo upload. **No logo is composited by default if the user skips this** — see §8.9 for why the earlier "bundled ICAI-approved logo" default was removed.
3. API keys: add LLM key (Claude or Gemini), search key (Tavily), image-gen key (required separately if the LLM provider is Claude — see §8.3), and email-sending key (Resend/Brevo) if not already set at the instance level. Tool is non-functional for that user until at least an LLM key is present; a clear in-app checklist shows what's missing.
4. Topic/source selection: toggle topics from the curated default list (grouped by practice area) and/or add custom source URLs.

### 7.2 Daily automated run
1. A scheduled job (Cloudflare Cron Trigger) fires once a day and, in that single invocation, iterates over all active users, running the research step for each based on their saved topics/sources (see §8.5 for the scaling note on this design).
2. Runs the research step for all three content types: news search, next concept in rotation, and any upcoming deadlines within the reminder window.
3. Resulting content items are queued in the user's dashboard as "ready to draft" — nothing is auto-generated into a full post without the user picking an item, to keep API usage (and cost) under the user's control.

### 7.3 On-demand run
- A "Run Now" button lets the user trigger the same research step immediately, independent of the daily schedule, for when they want fresh options right away. Rate-limited per user (see §9) so it can't be used to spam the underlying APIs.

### 7.4 Draft → review → export
1. User picks a content item → tool generates the base post + runs all checks + shows scores and any flags.
2. User can edit via natural-language instruction (like the reference tool's `/api/edit`) or manually.
3. Once satisfied, user clicks "Repurpose" → tool generates Instagram, WhatsApp, and Email versions from the approved base post, plus a generated image (if an image provider is configured).
4. Status moves draft → reviewed → approved. Approved items are excluded from future research (no repeat topics/sources) and appear in a "ready to publish" list with copy-to-clipboard / download buttons per channel — user posts manually wherever they choose.
5. Optional: user logs basic performance metrics after publishing (likes/comments/impressions) for their own tracking — same manual-entry pattern as the reference tool.

### 7.5 Admin (per instance)
- Whoever set up the instance (first user, or a designated admin role) can view all users on that instance, deactivate accounts, and manage instance-wide default settings (default prompts, curated source list, statutory deadline calendar).

### 7.6 Screens / information architecture

A frontend build needs a concrete page list, which v1 of this PRD didn't specify. Proposed screens:

- **Public:** Login, Sign up, Forgot/reset password
- **Onboarding wizard:** Voice/brand profile → API keys → Topics & sources (three short steps, skippable/resumable)
- **Dashboard:** Today's surfaced content items across all three content types, grouped, with a "Run Now" button and per-user API-key status checklist
- **Draft workspace:** Generated post, all check scores/flags, natural-language edit box, "Repurpose" action, image preview
- **Repurposed output view:** LinkedIn / Instagram / WhatsApp / Email tabs, each with copy-to-clipboard and download
- **History:** Past drafts/approved posts, filterable by status and content type
- **Performance log:** Manual metric entry per published post
- **Settings:** Profile (voice/brand), API Keys, Topics & Sources, Prompts (advanced)
- **Admin (admin role only):** Users, Source/Topic defaults, Deadline calendar editor
- **Error/empty states to design explicitly:** no API key configured yet, generation failed (bad/expired key, provider outage), no content items surfaced today, a draft flagged by the plagiarism or ICAI-compliance check

## 8. Functional requirements by module

### 8.1 Authentication & user management
- Email + password signup. Passwords hashed with **PBKDF2-HMAC-SHA256 via the Workers-native WebCrypto `SubtleCrypto` API** — not `bcrypt`/`argon2` from npm, whose standard packages rely on native bindings the Cloudflare Workers runtime does not support. A WASM-compiled scrypt/argon2 library built specifically for edge runtimes is a valid upgrade later if a stronger KDF is wanted; the standard Node packages are not.
- Sessions: an **opaque, cryptographically random token** (not a self-contained JWT) stored in a `sessions` table (`user_id`, `expires_at`) and set as an `httpOnly`, `Secure`, `SameSite=Lax` cookie. This is simpler than JWT and, importantly, trivially revocable — deleting the row logs the session out immediately, which a stateless JWT cannot do without extra denylist machinery.
- Login and signup endpoints are rate-limited per IP/email (Cloudflare's built-in rate-limiting rules, or a simple D1-backed counter) to block brute-force login attempts and signup spam — necessary since signup is fully open on a public URL.
- State-changing requests (settings, key management, approvals) are protected against CSRF, since auth is cookie-based — `SameSite=Lax` plus a custom header check on state-changing routes is sufficient; no separate CSRF-token infrastructure is needed.
- Password reset via emailed link (requires the BYOK email API key).
- Admin role: at least the first user on an instance is admin by default; admins can view/deactivate other users.

### 8.2 Voice/brand profile
- Fields: name, designation, firm name, specialization area(s) (multi-select from a tax/audit/GST/company-law/etc. list, plus free text), tone preference (formal ↔ conversational slider or preset), target audience (individual taxpayers / SME clients / fellow professionals / general public), custom banned-words list, optional logo upload (image file, stored in Cloudflare R2 — see §8.3 — and referenced in image generation), signature/sign-off line.
- All fields feed directly into the system prompt used for generation — this is the mechanism that keeps content from sounding templated across different users.
- **Membership number / FRN (optional, per-channel toggle) — new in v3.** The 2008 Advertisement Guidelines make membership number/FRN mandatory on a formal "write-up," but the ESB Social Media Advisory doesn't impose that on ordinary educational social posts. Rather than force it onto every casual post, store it once here and let the user toggle "include membership no." per output channel (e.g. on for a firm/practice-account post, off for a personal educational post).
- **Other non-CA business ventures (optional, free text/list) — new in v3.** Names of separate businesses the user runs (coaching institute, recruitment agency, real estate, etc.) that must never be cross-promoted using the "CA" designation or the CA practice's identity. Feeds the firewall check in §8.7.1 — this generalizes the report's Ketul-specific finding (§8) into a reusable feature for any CA running a side business.
- **Certificate of Practice (COP) self-certification checkbox — new in v4.** "I hold a valid Certificate of Practice issued by ICAI." Unchecked by default. This is the gate for the ICAI-logo feature below, not just a disclaimer — the logo selector in image generation (§8.9) stays disabled until this is checked. Self-certification only (the tool has no way to verify COP status against ICAI's actual register); the UI copy should say so plainly.

**Note on the ICAI "CA logo":** the 2008 Advertisement Guidelines list "CA logo" as permitted content within a compliant write-up — so a member displaying it isn't inherently prohibited. Ketul has decided (§12, item 2) that the tool will ship the official logo as a selectable, opt-in asset gated behind the COP checkbox above, once the artwork and usage spec are in hand — not a default applied to every signup.

### 8.3 API key & asset management (BYOK)
- Per-user settings screen to add/update/remove keys for: LLM provider (Claude or Gemini — user picks one as their active provider), search provider (Tavily), image generation, and — at the instance level, not per-user, since it's used for account emails — an email-sending API key.
- **Image-generation capability check:** Claude has no image-generation API. If the user's chosen LLM provider is Claude, the settings screen must require a separate image-capable provider key (e.g. Gemini/Imagen) before enabling the image-generation feature, and warn clearly rather than let it fail silently at generation time. A user on Gemini can use one key for both text and image.
- Keys encrypted at rest using **AES-GCM via WebCrypto**, keyed by a server-side secret the deployer sets once at deploy time (`wrangler secret put ENCRYPTION_KEY`). Only a masked/last-4 confirmation is ever returned to the frontend after saving — never the plaintext key. Operational note for the README: if this secret is ever rotated without re-encrypting existing rows, previously saved keys become unreadable and affected users must re-enter them.
- Binary assets (uploaded logos, generated images) are stored in **Cloudflare R2**, not D1 — D1 (SQLite) is not designed for large BLOBs; D1 stores only the R2 object reference/URL.

### 8.4 Topics & sources
- Curated default source list grouped by topic: Direct Tax, GST, Company Law/MCA, Audit & Assurance, RBI/Banking, SEBI/Capital Markets, International Tax/FEMA, Ind AS/Accounting Standards, Budget/Finance Bill, ICAI announcements — each with 3-6 known-good source domains (e.g. incometaxindia.gov.in, gst.gov.in, mca.gov.in, rbi.org.in, sebi.gov.in, icai.org, taxguru.in, livelaw.in).
- Users toggle topics/sources on/off and can add arbitrary custom source URLs.
- This list doubles as the `include_domains` filter for the search API call, same pattern as the reference tool's Tavily integration.
- **Service-exclusivity tag (new in v3).** Each topic carries an `exclusive` / `non_exclusive` tag, used by the push/pull distribution advisory in §8.7.1 and §8.8. Proposed default classification, per the 13th Edition's own examples of non-exclusive services (consultancy, accounting, tax advisory):

| Topic | Classification | Why |
|---|---|---|
| Audit & Assurance | **Exclusive** | Statutory audit, tax audit, and assurance are CA-reserved by law — push-mode promotion is not extended to these even under the 2026 liberalisation |
| Direct Tax | Non-exclusive | Tax advisory the report cites as an example of a liberalised service |
| GST | Non-exclusive | Advisory in nature |
| Company Law/MCA | Non-exclusive | Advisory/consultancy, overlaps with CS practice |
| RBI/Banking | Non-exclusive | Advisory in nature |
| SEBI/Capital Markets | Non-exclusive | Advisory in nature |
| International Tax/FEMA | Non-exclusive | Advisory in nature |
| Ind AS/Accounting Standards | Non-exclusive | Advisory/consultancy in nature |
| Budget/Finance Bill | Non-exclusive | Commentary/news, not a service offering |
| ICAI announcements | Non-exclusive (informational) | Not itself a service |

  This classification is my own reading of the report's examples, not a line-by-line ICAI ruling — **flagged in §12 for Ketul to confirm**, since misclassifying an exclusive service as non-exclusive has real professional-misconduct exposure, not just a UX inconvenience.

### 8.5 Scheduled research engine
- Implemented as a **single daily Cloudflare Cron Trigger** whose handler iterates over all active users in that one invocation — Cloudflare does not support a separate schedule per user, so this is one job, not many. Per user, it runs a search-provider query (or falls back to the LLM's own web-search/grounding tool if no search key is set) across their enabled sources, filtered by their topics.
- **Scaling note:** because each user's research step makes sequential external API calls (search + LLM), a single invocation looping over a very large number of users could approach Cloudflare Workers' execution-duration/CPU-time limits. At the expected scale (§4 — an individual CA or small firm's few staff per instance) this is a non-issue. If a deployer's instance ever grows past roughly a few dozen users, the run should be restructured to fan out (e.g. Cloudflare Queues, or chained sub-invocations) instead of looping serially. Verify current Cloudflare Queues pricing/free-tier terms before depending on it, since instance cost must stay at $0 — this may require a paid Workers plan and should not be assumed free without checking at implementation time.
- Deduplicates against previously-surfaced/used source URLs (exclusions table) so the same article never resurfaces.
- Also checks the concept rotation and the deadline calendar for that user's upcoming items.
- Failures for one user (bad API key, rate limit, etc.) must not block the run for other users — isolated per-user error handling.

### 8.6 Content generation pipeline
- Given a selected content item (news article / concept / deadline) and the user's voice profile, calls the user's configured LLM to draft the base LinkedIn post.
- System prompt is user-editable (like the reference tool's Settings → Prompts panel) with a sensible bundled default per content type.
- Returns word count and all check scores alongside the post text.

### 8.7 Quality & compliance checks
- **SEO score** (/100)
- **AEO score** (/100) — answer-engine/AI-search optimization, same concept as the reference tool
- **Plagiarism check** — Clean/Flagged
- **ICAI compliance check** — real ruleset as of v3, sourced from Ketul's compliance report (see §8.7.1 for the full rules, §15 for sourcing/caveats). No longer a generic placeholder.
- **Persona panel** — 2-3 AI-reviewer personas giving a verdict + score + recommendation (post as-is / post with one change / rewrite required), redesigned generically for a CA content audience (e.g. "Target Client", "Fellow Professional", "Practice Growth Reviewer") rather than the reference tool's BoardroomCXO-specific personas. This panel evaluates engagement/quality only — compliance risk is the separate ICAI check above, so the two shouldn't be conflated in the UI.
- All checks run automatically as part of generation, not as a separate manual step.

#### 8.7.1 ICAI compliance ruleset (detailed) — new in v3

**Legal basis:** Clauses (6) and (7) of Part I of the First Schedule to the Chartered Accountants Act, 1949 bar solicitation and advertisement of professional attainments, respectively. The Council's Advertisement (Write-up) Guidelines, 2008 define what a compliant write-up may contain; the ESB Social Media Advisory of 22 Oct 2022 extends those limits to firm/practice social accounts while allowing personal-capacity educational content; and the 13th Edition Code of Ethics (effective 1 April 2026) permits "push" promotion for **non-exclusive** services only, while the core bar on solicitation, testimonials, superiority claims, and comparative advertising remains fully intact regardless of push/pull mode. This tool's content types are commentary/explainer/reminder posts, not client-facing service ads — so most generated content is inherently closer to the "educational" end the guidelines protect, but the checks below exist because it's easy for a well-meaning draft to drift into solicitation language without anyone intending it.

**Rule categories (seed data for an admin-managed, instance-wide `compliance_rules` table — see §8.13):**

| Category | Rule | Severity | Example trigger language |
|---|---|---|---|
| Testimonials / client references | Never name or imply a specific client, quote a client endorsement, or tell a "before/after" client story | Block | "as our client X experienced", "case study: [Client] Ltd", any named client (past or present) |
| Superiority / comparative claims | No unverifiable superiority, ranking, or comparison to other CAs/firms | Block | "leading firm", "best CA firm", "top rated", "no. 1", "unmatched", "better than other CAs" |
| Fees / pricing | No fee figures, discounts, or "free service" framing | Block | "₹5,000 package", "free consultation", "at the lowest fees" |
| Awards / certifications / grading | No mention of awards, ISO/other certification, or third-party grading or ranking | Block | "ISO 9001 certified", "Tier 2 firm", "award-winning practice" |
| Media coverage / institute association | No claims of media features, or of special association with ICAI or Government bodies | Block | "as featured in", "special invitee at an ICAI committee", "empanelled with [Government body]" |
| Self-promotional CSR/social activity | No CSR/donation/social-activity mentions used for image-building | Block | "we proudly donated", "our CSR initiative" |
| Direct solicitation phrasing | No explicit invitation to hire/engage framed as an advertisement, as distinct from general availability-to-help framing | Block | "contact us for the best audit services", "hire us today", "book your consultation now" |
| Non-CA business cross-promotion (firewall) | Flag if a post uses the "CA" designation/prefix while also promoting a venture listed in the user's "other non-CA business ventures" field (§8.2) | Block | Post mentions both the CA prefix/practice and a configured venture name in the same piece of content |
| Push-mode distribution of an exclusive-service topic | Warn (not block — the tool can't control where a user pastes content) when repurposing content tagged under an **exclusive** topic (§8.4) into a push-style channel (WhatsApp broadcast, email) | Warn | Driven by the content item's topic-exclusivity tag, not by specific phrases |
| Dignity | Flag derogatory, sensational, or undignified tone | Block | profanity, inflammatory language, personal attacks |

- The **firewall rule** generalizes the report's Ketul-specific finding (his training/recruitment ventures must stay structurally and promotionally separate from his CA identity) into a feature any CA with a side business can use.
- The **push/pull advisory** reflects that the 2026 liberalisation only extends push promotion to non-exclusive services; exclusive services (statutory/tax audit, assurance) stay pull-only regardless of channel. Because this tool never auto-sends anything (§3), this can only ever be a warning banner at export time, not an enforced block — the user can still ignore it when they paste the content themselves.
- **Font-size / write-up formatting rule (2008 Guidelines cap formal write-up text at 14pt):** doesn't map cleanly onto a LinkedIn/Instagram/WhatsApp post body, since platform UI — not this tool — controls that. It's only relevant to the image-generation feature (§8.9) if practice particulars (name, FRN, contact) are rendered directly onto an image: keep such text visually secondary to the headline rather than trying to enforce an exact point-size equivalent, which doesn't translate cleanly to pixel dimensions.
- This ruleset is **advisory, not a compliance guarantee** — consistent with the existing non-goal in §3. It flags likely-problematic language; the CA remains responsible for the final call.

### 8.8 Multi-channel repurposing
- From the approved base LinkedIn post, generate: Instagram caption + hashtags, WhatsApp-formatted message, Email newsletter version (subject line + body), following the same one-call repurposing pattern as the reference tool's `/api/repurpose`.
- Each version respects platform-specific constraints (length, formatting, hashtag rules) defined in an editable system prompt.
- **Push/pull compliance banner (new in v3):** when exporting the WhatsApp or Email version of a draft whose content item is tagged as an **exclusive**-service topic (§8.4), show a visible advisory that push-style distribution (broadcast lists, bulk email) isn't permitted for CA-exclusive services under ICAI's rules — see §8.7.1. This is advisory only; the tool has no way to block what the user does after copying the text.

### 8.9 Image generation
- Calls an image-generation API directly (via the user's configured provider — see §8.3 for the Claude/Gemini capability constraint) to produce a ready-to-use image with the post's headline text composited in.
- **Logo default:** the tool composites the user's own uploaded logo by default if they've provided one, using the reference tool's flexible direct-composite treatment (transparent-blended onto the image's dark gradient background). It does **not** auto-composite any bundled logo for anyone by default.
- **ICAI logo — artwork and usage policy now in hand (resolved in v6).** A user who has checked the COP self-certification box (§8.2) can additionally *select* the official ICAI "CA India" logo as an alternative to their own upload — an explicit per-user choice, never a bundled default. Official artwork (transparent PNG + AI/EPS/vector-PDF masters) and ICAI's official 2023 usage guideline are in `assets/icai-logo/official/` and `assets/icai-logo/usage-spec.md`.
- **Design constraint discovered from the actual usage policy (v6) — this changes how this specific logo must render:** ICAI's guideline explicitly bars recoloring, rotating, cropping, shrinking/distorting the logo, and — critically — bars placing it on anything other than its native white background (a red background is shown as an explicit "don't" example). This means the ICAI logo **cannot** use the same direct-transparent-composite-onto-dark-gradient treatment as a user's own logo. Implementation requirement: render the ICAI logo inside its own white card/badge area within the generated image (e.g. a white rounded rectangle in a corner), never blended transparently onto the dark background. This is now a concrete build requirement for the image-generation code (task tracked in the project repo), not an open PRD question.
- No numeric minimum-size/clear-space was specified in ICAI's guideline — a sensible legibility-floor default is used where the policy is silent (see `usage-spec.md`), consistent with this PRD's general approach of using generic defaults only where official specs don't otherwise cover something.
- Headline generation step (5 options, scored) reused from the reference tool's `/api/headline` pattern, feeding into the image prompt.

### 8.10 Approval workflow & history
- Status lifecycle: draft → reviewed → approved (mirrors the reference tool's draft/review/approved/published states).
- Approving a content item adds its source (URL, concept, or deadline instance) to that user's exclusions so it's never resurfaced.
- Full history view of past drafts/approved posts per user, with optional manual performance logging.

### 8.11 Admin/settings panel
- Manage prompts (per content type, per check), manage the curated source/topic list defaults, manage users (view/deactivate) — instance-wide, admin-only.
- Manage the statutory deadline calendar entries (add/edit/remove upcoming due dates) — this is instance-wide seed data the admin can keep current.

### 8.12 Compliance/deadline calendar
- Seed data: recurring statutory due dates (monthly GST returns, TDS deposit dates, quarterly advance tax, annual ITR/ROC filings) — a static, editable table, not a live feed (no reliable public API for this; admin updates it directly).
- Deadline reminder content items generated N days ahead of each due date (configurable).

### 8.13 Data model (schema outline)

Not present in the v1 draft — added so backend work has a concrete starting schema. All tables scoped by `user_id` except where noted as instance-wide.

| Table | Purpose | Key fields |
|---|---|---|
| `users` | Account records | id, email, password_hash, role, active, created_at |
| `sessions` | Revocable login sessions | id (opaque token), user_id, expires_at |
| `voice_profiles` | Per-user branding/voice (1:1 with users) | user_id, name, designation, firm_name, specializations (json), tone, audience, banned_words (json), logo_r2_key, signature_line, membership_no, other_ventures (json) *(last two new in v3)* |
| `api_keys` | Encrypted BYOK credentials | id, user_id (nullable for instance-level email key), provider, encrypted_value, last4, updated_at |
| `user_sources` | Enabled/custom research sources | id, user_id, topic_key, url, is_custom |
| `topics` *(new in v3)* | Instance-wide topic catalogue with compliance tagging | key, label, exclusivity (`exclusive`/`non_exclusive`) |
| `compliance_rules` *(new in v3)* | Admin-managed ICAI ruleset (§8.7.1), not user-editable like stylistic banned words | id, category, pattern/keyword, severity (block/warn), guidance_note |
| `content_items` | Surfaced research results awaiting action | id, user_id, type (news/concept/deadline), source_ref, surfaced_at, status |
| `drafts` | Generated content + all check results | id, user_id, content_item_id, content_type, base_post, instagram_post, whatsapp_post, email_post, image_r2_key, seo_score, aeo_score, plagiarism_flag, icai_flag, persona_panel (json), status, created_at, approved_at |
| `exclusions` | Prevents resurfacing published/approved sources | id, user_id, type, value, reason |
| `concepts` | Instance-wide seed list for concept-explainer content | id, topic_key, title, prompt_seed |
| `deadlines_calendar` | Instance-wide statutory due-date seed data | id, title, category, recurrence_rule, next_due_date, reminder_days_before |
| `performance_log` | Manual post-publish metrics | id, draft_id, platform, likes, comments, reposts, impressions, logged_at |
| `prompts` | Editable system prompts, instance default or per-user override | key, value, user_id (nullable), category |

## 9. Non-functional requirements

- **Cost:** $0 to Ketul to distribute (GitHub only). $0 to the deploying CA to run at reasonable usage (Cloudflare Pages/Workers/D1/R2 free tier + BYOK for all AI/search/email providers, all of which have free tiers suitable for individual/small-firm usage).
- **Security:** passwords hashed via edge-compatible PBKDF2 (§8.1), API keys encrypted at rest (§8.3), opaque revocable session tokens in httpOnly cookies, CSRF protection on state-changing routes, rate limiting on auth endpoints, no plaintext secret ever round-tripped to the frontend after initial save.
- **Self-hosting ease:** one `wrangler.toml`, one schema file, a documented list of required secrets, a README with step-by-step deploy instructions assuming minimal prior Cloudflare experience.
- **Isolation:** per-user data queries always scoped by user ID; no cross-user data leakage within a shared instance.
- **Backups:** D1 has no built-in backup system for a self-hosted instance — the README must document a periodic `wrangler d1 export` procedure so deployers don't lose data with no recovery path.
- **Schema migrations:** future schema changes ship as numbered migration files, not edits to the original `schema.sql`, so a self-hoster pulling updates from GitHub can apply them safely without wiping or corrupting existing data.
- **Testing:** the check-scoring logic and the full research → generate → repurpose pipeline need automated tests (unit tests per check, an integration test against mocked provider responses) before this is reasonably called production-ready for public distribution — none existed in the v1 draft.
- **Responsive & accessible:** usable on mobile viewports (CAs will often review drafts from their phone) and meets basic WCAG AA contrast/labeling. Not a hard v1 blocker, but the UI should not be designed in a way that forecloses it.
- **Abuse protection:** per-user rate limits on generation/research requests (a sane daily cap) protect the deployer's own Cloudflare free-tier request/CPU budget from runaway loops or a compromised account — independent of the fact that the underlying AI cost itself is BYOK.
- **Extensibility:** backend API layer cleanly separated so a future Python microservice (for heavier NLP/plagiarism/report-generation work, scope TBD) can be added later as an independently-callable service, without requiring a rewrite of the Cloudflare backend.
- **License:** MIT.

## 10. Tech stack

- **Frontend:** React (build step via Vite), deployed as static output on Cloudflare Pages.
- **Backend:** Cloudflare Pages Functions (JS/TS), same serverless-function-per-route pattern as the reference tool.
- **Database:** Cloudflare D1 (SQLite) for structured data.
- **Object storage:** Cloudflare R2 for binary assets — uploaded logos and generated images. Not present in the v1 draft; D1 alone is the wrong tool for this.
- **Scheduling:** Cloudflare Cron Triggers for the daily research run (see §8.5 for the single-invocation/fan-out scaling note).
- **Password hashing:** WebCrypto PBKDF2 (native, no dependency) — explicitly not the standard `bcrypt`/`argon2` npm packages, which require native bindings unavailable in Workers.
- **External APIs (all BYOK):** Claude or Gemini (LLM), Tavily (search — with LLM-native web search/grounding as a fallback if no key is set), a separate image-capable provider if the LLM choice is Claude (Gemini/Imagen if the LLM choice is Gemini), Resend or Brevo (transactional email, called over HTTP — Workers cannot make raw SMTP/TCP connections, so an HTTP-based email API is a requirement, not just a preference).
- **Future extension point:** an independently-hosted Python microservice (e.g. FastAPI on Render/Railway free tier), called over HTTP from the Cloudflare backend, for whatever heavier processing need emerges later.

## 11. Decisions already made (from requirements discussion + this review)

| Decision | Choice |
|---|---|
| Repo | New, standalone repo (this one) — no BoardroomCXO code/branding reused |
| Tenancy | Fully isolated per-user workspace within a shared instance |
| API keys | Mandatory BYOK for every external service — zero ongoing cost to Ketul or the deployer |
| Daily trigger | Fully automatic daily cron (single invocation looping over users — see §8.5), plus on-demand manual run |
| Auth | Custom email + password, in-app, fully open signup |
| Channels | LinkedIn, WhatsApp, Email, Instagram — all four |
| Images | Actually generated via API, not just a copy-paste prompt |
| ICAI compliance *(resolved in v3)* | Real ruleset embedded from Ketul's compliance report — see §8.7.1; no longer a placeholder |
| "EEO check" | Confirmed to mean AEO (Answer Engine Optimization) |
| Sources | Curated default list (grouped by topic) + custom additions |
| Delivery | Copy-paste/export only — tool never auto-posts or auto-sends on the user's behalf |
| Monetization | Fully free, open-source, no billing |
| NotebookLM | Dropped — no public API exists for it |
| Deployment model | Self-hosted only — each CA/firm deploys their own instance; no centrally-hosted version Ketul operates |
| Content types | All three: news commentary, concept explainer, deadline reminders |
| Voice profile | Everything (name, designation, firm, specialization, tone, audience) + optional logo upload |
| Frontend | React |
| Python | Not needed in v1; keep the door open via a separate microservice later, not a v1 requirement |
| Signup approval | Fully open — no admin approval gate |
| License | MIT |
| **Session mechanism** *(new)* | Opaque random token in a `sessions` table + httpOnly cookie, not JWT — trivially revocable |
| **Password hashing** *(new)* | WebCrypto PBKDF2 (edge-compatible) — standard `bcrypt`/`argon2` npm packages don't run in Workers |
| **Object storage** *(new)* | Cloudflare R2 added for logos/generated images — D1 holds metadata only |
| **Image provider constraint** *(new)* | Claude has no image API — image generation requires a separate image-capable key (e.g. Gemini) if the user's LLM provider is Claude |
| **Default logo compositing** *(reversed)* | No longer defaults to a bundled "ICAI-approved" logo — composites only a user-uploaded logo, pending confirmation this is compliant to bundle at all (see §12) |
| **ICAI ruleset sourcing** *(new in v3)* | Ketul's compliance report embedded as the seed data for `compliance_rules` (§8.7.1); topic exclusivity tags and the ventures-firewall field added to support it |
| **ICAI logo — opt-in, COP-gated, artwork resolved** *(v4, resolved v6)* | Official artwork + usage policy received; ships as a selectable asset (not a default), gated behind a "Certificate of Practice" self-certification checkbox (§8.2, §8.9). Must render on its own white badge area, not the dark-gradient direct-composite treatment used for a user's own logo. |

## 12. Open items — pending from Ketul before/near implementation

1. ~~ICAI advertising/solicitation guidelines~~ — **resolved in v3**: embedded from Ketul's compliance report (§8.7.1). Residual caveat: the report itself notes the 13th Edition's clause-level text and any implementing FAQ were "still being finalised" as of the report's writing — revisit the ruleset once ICAI publishes the final notified text, per §15.
2. ~~"CA logo" artwork and usage spec~~ — **fully resolved in v6 (2026-07-07).** Ketul supplied ICAI's official "Guidelines (2023) for using the new CA India logo for CA members" plus the official artwork (transparent PNG + AI/EPS/vector-PDF masters), now in `assets/icai-logo/official/` and extracted into `assets/icai-logo/usage-spec.md`. This surfaced a real design conflict: the guideline bars placing the logo on anything but its native white background (and bars recoloring/rotating/cropping/distorting) — incompatible with the original dark-gradient direct-composite design in §8.9. Fixed: the ICAI logo now renders inside its own white card/badge area within generated images; a user's own uploaded logo is unaffected and keeps the original flexible treatment. The COP self-certification gate (§8.2, §8.9) remains a required feature to build.
3. ~~Confirm the proposed topic exclusivity classification~~ — **accepted as-is for v1 (2026-07-07)**: proceeding with the classification in §8.4. It lives in an admin-editable table (`topics`, §8.13), not hard-coded, so any correction later is a data edit, not a code change.
4. ~~Confirm curated source list per topic~~ — **accepted as-is for v1 (2026-07-07)**: proceeding with the list in §8.4, editable later via the admin Source/Topic defaults screen (§7.6, §8.11).
5. ~~Confirm statutory deadline calendar seed data~~ — **accepted as-is for v1 (2026-07-07)**: proceeding with placeholder seed dates for GST/TDS/ITR/ROC; the admin deadline-calendar editor (§8.11) is the intended place to correct exact dates before relying on the reminders in practice.

## 13. Suggested phasing

- **v1 (MVP):** Auth (with the corrected hashing/session design), voice profile (incl. membership no. and ventures-firewall fields), BYOK settings (with the image-provider capability check), curated topics/sources (with exclusivity tags), manual "Run Now" research + generate + checks (embedded ICAI ruleset, §8.7.1) + repurpose (incl. push/pull advisory) + image generation, approval workflow, basic history, core automated tests.
- **v1.1:** Daily cron automation, concept explainer and deadline-reminder content types, admin panel (user management, prompt/source editing, ICAI ruleset editing), performance logging.
- **v2+:** Refined ICAI ruleset once ICAI's final 13th-Edition FAQ/notified text is out, richer persona panel, resolution on the logo-bundling open item, optional Python microservice for heavier NLP/plagiarism work, queue-based fan-out if an instance's user count outgrows the single-invocation cron design.

## 14. Review findings & changes log (v2)

This section records what changed in this pass and why, so nothing is silently rewritten without a trail.

| Area | v1 issue found | Resolution in v2 |
|---|---|---|
| Compliance/product risk | Default behavior auto-stamped a bundled "ICAI-approved CA logo" on every generated image | Reversed to user-upload-only by default; added as an open item pending ICAI confirmation (§8.9, §12) |
| Backend/auth | `bcrypt`/`argon2` specified, but standard npm packages don't run in Cloudflare Workers (native bindings) | Specified WebCrypto PBKDF2 instead (§8.1, §10) |
| Backend/auth | Session mechanism left undecided ("cookies... or JWT") | Committed to opaque revocable tokens in a `sessions` table (§8.1) |
| Backend/data | No schema/data model existed | Added §8.13 with a full table outline |
| Backend/storage | No object storage for logo/image binaries; D1 isn't built for BLOBs | Added Cloudflare R2 (§8.3, §10) |
| Backend/images | Didn't account for Claude having no image-generation API | Added explicit capability check and required separate image-provider key when LLM = Claude (§8.3, §8.9) |
| Backend/scheduling | "Cron runs once a day per active user" implied per-user schedules, which Cloudflare doesn't support; didn't address Workers execution-time limits at scale | Clarified as one invocation looping over users, with an explicit scaling boundary and fan-out fallback noted (§8.5) |
| Security | No rate limiting or spam protection on a fully-open public signup/login | Added (§8.1, §9) |
| Security | No CSRF handling mentioned for cookie-based sessions | Added (§8.1) |
| Security | API key encryption mechanism was unspecified ("a server-side secret") | Specified AES-GCM via WebCrypto plus the key-rotation operational risk (§8.3) |
| Frontend/UX | No list of actual screens/pages for frontend work to scope against | Added §7.6 information architecture |
| Frontend/UX | No mention of streaming-progress UX, error/empty states, responsiveness, or accessibility | Added to §7.6 and §9 |
| Content/product | Concept-explainer sourcing was ambiguous (could read as LLM inventing concepts freely) | Clarified as static, admin-curated seed data (§6) |
| Ops | No backup or schema-migration strategy for self-hosted D1 instances | Added to §9 |
| Ops | No testing requirement anywhere in the document | Added to §9 and §13 |

## 15. ICAI compliance ruleset — sourcing, scope & caveats (v3)

- **Source:** a compliance report Ketul supplied (as of July 2026), citing the Chartered Accountants Act, 1949 (First Schedule Part I, Clauses (6) and (7); Sections 21A, 21B, 22G); the ICAI Website Guidelines (388th Council meeting, Feb 2020) and the 14 Oct 2020 Advisory's 29 prohibited-content items; the Advertisement (Write-up) Guidelines, 2008; the ESB Social Media Advisory of 22 Oct 2022; and the 13th Edition Code of Ethics, effective 1 April 2026 (approved at the 447th Council meeting, 12 Dec 2025).
- **What's in scope for this tool vs. not:** the 29-item Website Guidelines list governs a CA's *own website*, which isn't a content type this tool generates (v1's channels are LinkedIn, WhatsApp, Email, Instagram — no website/blog content type, per §6 and earlier decisions). The ruleset in §8.7.1 is drawn primarily from the 2008 Write-up Guidelines and the 2022 Social Media Advisory instead, since those directly govern the channels this tool actually produces content for. Many prohibitions overlap across all three documents (testimonials, superiority claims, fees, awards, media coverage), which is why the same categories recur.
- **Not in scope as a tool feature:** the report's Regulation 190A finding (a CA doing coaching/teaching must keep direct teaching hours under 25/week to retain attest-function eligibility) is a real-world time-tracking constraint the tool has no visibility into — it's a personal compliance matter for the user, not something a content-generation tool can check. Likewise, the aggregator-listing prohibition (no CA-exclusive-service listings on JustDial/Sulekha-type platforms) doesn't require a tool feature, since this tool never publishes to third-party directories.
- **Caveat carried forward from the source report:** the 13th Edition's granular clause-level text and any implementing FAQ were still being finalised at the time the report was written. The ruleset in §8.7.1 should be treated as a reasonable-effort encoding of the report's summary, not a verified quote of final notified text — revisit it once ICAI publishes the final wording, and lean conservative (favor pull/educational framing over push/promotional framing) in the meantime, per the report's own recommendation (Stage 3, point 8).
- **Not a legal opinion:** per the source report's own caveats section, and consistent with this PRD's existing non-goal (§3) that the ICAI check is a best-effort screen, not a substitute for the CA's professional judgment or actual legal advice.

---

*This document reflects a Q&A-driven requirements gathering session, a structured technical/security/UX review pass (v2), the embedding of a real ICAI compliance ruleset supplied by Ketul (v3), the ICAI-logo opt-in/COP-gating decision (v4), acceptance of all remaining open items for v1 purposes (v5), and receipt of ICAI's official logo artwork and usage policy with a corresponding image-generation design fix (v6). Implementation is underway — see the project repo for build progress. Outstanding non-blocking follow-up: revisit the ICAI compliance ruleset once ICAI publishes the 13th Edition's final notified text (§15).*
