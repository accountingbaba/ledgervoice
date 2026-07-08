-- LedgerVoice — D1 Database Schema (v1)
-- Run with: npm run db:init (remote) or npm run db:init:local (local dev)
--
-- Every table is scoped by user_id (fully isolated per-user workspace, PRD §4/§9)
-- except tables explicitly marked "instance-wide" below, which are shared admin-managed
-- reference data (curated sources, compliance rules, concepts, deadlines).

-- ── Accounts & sessions ──────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  -- PBKDF2-HMAC-SHA256 via WebCrypto, base64. PRD §8.1 — not bcrypt/argon2 (no native
  -- bindings in Workers).
  password_salt TEXT NOT NULL,
  -- random per-user salt, base64
  role TEXT NOT NULL DEFAULT 'member',
  -- 'admin' | 'member' — first user on an instance is admin by default (PRD §8.1)
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  -- opaque, cryptographically random token — not a JWT (PRD §8.1). Deleting the row
  -- revokes the session immediately.
  user_id TEXT NOT NULL REFERENCES users(id),
  expires_at TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Rate limiting for login/signup endpoints (PRD §8.1) — simple fixed-window counter.
CREATE TABLE IF NOT EXISTS rate_limits (
  rl_key TEXT PRIMARY KEY,
  -- e.g. 'login:<ip>' or 'signup:<email>'
  count INTEGER NOT NULL DEFAULT 0,
  window_start TEXT NOT NULL
);

-- ── Voice/brand profile ──────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS voice_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  name TEXT,
  designation TEXT,
  firm_name TEXT,
  specializations TEXT DEFAULT '[]',
  -- JSON array of topic keys
  tone TEXT DEFAULT 'conversational',
  audience TEXT DEFAULT 'sme_clients',
  banned_words TEXT DEFAULT '[]',
  -- JSON array, stylistic — distinct from the instance-wide compliance_rules below
  logo_r2_key TEXT,
  -- user's own uploaded logo, stored in R2; NULL until they upload one (PRD §8.2, §8.9)
  logo_choice TEXT NOT NULL DEFAULT 'none',
  -- 'none' | 'own' | 'icai_official' — which logo (if any) image generation should composite.
  -- 'icai_official' requires cop_self_certified = 1 and renders on its own white badge area,
  -- never the direct-transparent-composite treatment used for 'own' (PRD §8.9, assets/icai-logo/usage-spec.md)
  signature_line TEXT,
  membership_no TEXT,
  -- optional FRN/membership number; included per-channel via a toggle at export time, not
  -- forced onto every post (PRD §8.2)
  other_ventures TEXT DEFAULT '[]',
  -- JSON array of non-CA business names, feeds the cross-promotion firewall check (§8.7.1)
  cop_self_certified INTEGER NOT NULL DEFAULT 0,
  -- "I hold a valid Certificate of Practice" checkbox — gates the ICAI-logo selector,
  -- self-certification only, the tool cannot verify this against ICAI's register (§8.2)
  updated_at TEXT DEFAULT (datetime('now'))
);

-- ── API keys (BYOK) ──────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS api_keys (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id),
  -- nullable: the transactional-email key is instance-level, not per-user (§8.3)
  provider TEXT NOT NULL,
  -- 'llm_claude' | 'llm_gemini' | 'search_tavily' | 'image_gemini' | 'email_resend' | 'email_brevo'
  encrypted_value TEXT NOT NULL,
  -- AES-GCM ciphertext, base64
  iv TEXT NOT NULL,
  -- AES-GCM nonce, base64, unique per encryption
  last4 TEXT,
  -- masked confirmation shown in the UI — never the plaintext key (§8.3)
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  UNIQUE(user_id, provider)
);

-- ── Topics & sources ─────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS topics (
  -- instance-wide catalogue (PRD §8.4)
  key TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  exclusivity TEXT NOT NULL DEFAULT 'non_exclusive'
  -- 'exclusive' | 'non_exclusive' — drives the push/pull distribution advisory (§8.7.1, §8.8)
);

CREATE TABLE IF NOT EXISTS curated_sources (
  -- instance-wide reference list shown during onboarding/topic selection (PRD §8.4)
  id TEXT PRIMARY KEY,
  topic_key TEXT NOT NULL REFERENCES topics(key),
  domain TEXT NOT NULL,
  label TEXT
);

CREATE TABLE IF NOT EXISTS user_sources (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  topic_key TEXT REFERENCES topics(key),
  url TEXT NOT NULL,
  is_custom INTEGER NOT NULL DEFAULT 0,
  enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_user_sources_user ON user_sources(user_id);

-- ── ICAI compliance ruleset (instance-wide, admin-managed) ───────────

CREATE TABLE IF NOT EXISTS compliance_rules (
  -- Seed data sourced from Ketul's ICAI compliance report (PRD §8.7.1). Deliberately NOT
  -- user-editable like the stylistic banned_words list above — only an admin can change
  -- these, since they encode actual professional-conduct rules, not style preferences.
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  pattern TEXT NOT NULL,
  -- keyword/phrase or short description of the pattern to detect
  severity TEXT NOT NULL DEFAULT 'block',
  -- 'block' | 'warn'
  guidance_note TEXT
  -- shown to the user when this rule flags a draft
);

-- ── Content pipeline ─────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS concepts (
  -- instance-wide seed list for concept-explainer content (PRD §6, §8.13) — static and
  -- admin-curated, never invented on the fly by the LLM
  id TEXT PRIMARY KEY,
  topic_key TEXT REFERENCES topics(key),
  title TEXT NOT NULL,
  prompt_seed TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS deadlines_calendar (
  -- instance-wide statutory due-date seed data (PRD §8.12) — placeholder dates, accepted
  -- as-is for v1 per PRD §12; admin should verify/correct via the admin panel before
  -- relying on reminders in practice
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT,
  -- topic_key-like grouping, e.g. 'gst', 'direct_tax', 'company_law'
  recurrence_rule TEXT NOT NULL,
  -- human-readable recurrence description (e.g. 'monthly, 20th') — not a full RFC5545 RRULE in v1
  next_due_date TEXT,
  reminder_days_before INTEGER NOT NULL DEFAULT 7
);

CREATE TABLE IF NOT EXISTS content_items (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  type TEXT NOT NULL,
  -- 'news' | 'concept' | 'deadline'
  topic_key TEXT REFERENCES topics(key),
  source_ref TEXT,
  -- URL for news, concepts.id for concept, deadlines_calendar.id for deadline
  label TEXT,
  summary TEXT,
  surfaced_at TEXT DEFAULT (datetime('now')),
  status TEXT NOT NULL DEFAULT 'new'
  -- 'new' | 'drafted' | 'dismissed'
);
CREATE INDEX IF NOT EXISTS idx_content_items_user ON content_items(user_id);

CREATE TABLE IF NOT EXISTS drafts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  content_item_id TEXT REFERENCES content_items(id),
  content_type TEXT NOT NULL,
  -- 'news' | 'concept' | 'deadline'
  base_post TEXT,
  instagram_post TEXT,
  whatsapp_post TEXT,
  email_subject TEXT,
  email_post TEXT,
  image_r2_key TEXT,
  seo_score INTEGER,
  aeo_score INTEGER,
  plagiarism_flag TEXT,
  -- 'Clean' | 'Flagged'
  icai_flag TEXT,
  -- 'Clean' | 'Flagged'
  icai_notes TEXT DEFAULT '[]',
  -- JSON array of { category, severity, note } from compliance_rules matches (§8.7.1)
  persona_panel TEXT DEFAULT '{}',
  -- JSON: per-persona verdict/score + consensus/recommendation (§8.7)
  status TEXT NOT NULL DEFAULT 'draft',
  -- 'draft' | 'reviewed' | 'approved'
  created_at TEXT DEFAULT (datetime('now')),
  approved_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_drafts_user ON drafts(user_id);

CREATE TABLE IF NOT EXISTS exclusions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  type TEXT NOT NULL,
  -- 'source_url' | 'concept_id' | 'deadline_instance'
  value TEXT NOT NULL,
  reason TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(user_id, type, value)
);

CREATE TABLE IF NOT EXISTS performance_log (
  id TEXT PRIMARY KEY,
  draft_id TEXT NOT NULL REFERENCES drafts(id),
  platform TEXT DEFAULT 'linkedin',
  likes INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  reposts INTEGER DEFAULT 0,
  impressions INTEGER DEFAULT 0,
  notes TEXT,
  logged_at TEXT DEFAULT (datetime('now'))
);

-- ── Prompts (editable, instance default or per-user override) ───────

CREATE TABLE IF NOT EXISTS prompts (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL,
  -- e.g. 'prompt_news_commentary', 'prompt_concept_explainer', 'prompt_repurpose'
  value TEXT NOT NULL,
  user_id TEXT REFERENCES users(id),
  -- NULL = instance-wide default; set = this user's override
  category TEXT,
  label TEXT,
  updated_at TEXT DEFAULT (datetime('now')),
  UNIQUE(key, user_id)
);
