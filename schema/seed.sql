-- LedgerVoice — instance-wide seed data
-- Run with: wrangler d1 execute ledgervoice-db --file=./schema/seed.sql
--
-- Everything in this file is admin-editable after seeding (via the admin panel, task #10) —
-- these are starting defaults per PRD §12 "accepted as-is for v1", not hard-coded values.

-- ── Topics (PRD §8.4) ─────────────────────────────────────────────────

INSERT OR IGNORE INTO topics (key, label, exclusivity) VALUES
  ('direct_tax', 'Direct Tax', 'non_exclusive'),
  ('gst', 'GST', 'non_exclusive'),
  ('company_law', 'Company Law / MCA', 'non_exclusive'),
  ('audit_assurance', 'Audit & Assurance', 'exclusive'),
  ('rbi_banking', 'RBI / Banking', 'non_exclusive'),
  ('sebi_capital_markets', 'SEBI / Capital Markets', 'non_exclusive'),
  ('intl_tax_fema', 'International Tax / FEMA', 'non_exclusive'),
  ('ind_as', 'Ind AS / Accounting Standards', 'non_exclusive'),
  ('budget_finance_bill', 'Budget / Finance Bill', 'non_exclusive'),
  ('icai_announcements', 'ICAI Announcements', 'non_exclusive');

-- ── Curated sources per topic (PRD §8.4) ──────────────────────────────

INSERT OR IGNORE INTO curated_sources (id, topic_key, domain, label) VALUES
  ('cs-01', 'direct_tax', 'incometaxindia.gov.in', 'Income Tax Department'),
  ('cs-02', 'direct_tax', 'taxguru.in', 'TaxGuru'),
  ('cs-03', 'direct_tax', 'livelaw.in', 'LiveLaw'),
  ('cs-04', 'gst', 'gst.gov.in', 'GST Portal'),
  ('cs-05', 'gst', 'taxguru.in', 'TaxGuru'),
  ('cs-06', 'gst', 'cbic.gov.in', 'CBIC'),
  ('cs-07', 'company_law', 'mca.gov.in', 'Ministry of Corporate Affairs'),
  ('cs-08', 'company_law', 'taxguru.in', 'TaxGuru'),
  ('cs-09', 'audit_assurance', 'icai.org', 'ICAI'),
  ('cs-10', 'audit_assurance', 'taxguru.in', 'TaxGuru'),
  ('cs-11', 'rbi_banking', 'rbi.org.in', 'Reserve Bank of India'),
  ('cs-12', 'sebi_capital_markets', 'sebi.gov.in', 'SEBI'),
  ('cs-13', 'intl_tax_fema', 'rbi.org.in', 'Reserve Bank of India (FEMA)'),
  ('cs-14', 'intl_tax_fema', 'taxguru.in', 'TaxGuru'),
  ('cs-15', 'ind_as', 'icai.org', 'ICAI (Ind AS)'),
  ('cs-16', 'budget_finance_bill', 'incometaxindia.gov.in', 'Income Tax Department'),
  ('cs-17', 'budget_finance_bill', 'business-standard.com', 'Business Standard'),
  ('cs-18', 'icai_announcements', 'icai.org', 'ICAI');

-- ── ICAI compliance ruleset (PRD §8.7.1) ──────────────────────────────

INSERT OR IGNORE INTO compliance_rules (id, category, pattern, severity, guidance_note) VALUES
  ('cr-01', 'testimonials_client_refs', 'named client, client endorsement, or before/after client story', 'block',
    'Never name or imply a specific client, past or present, or quote a client testimonial.'),
  ('cr-02', 'superiority_comparative', 'leading firm|best firm|top rated|no\\. ?1|number one|unmatched|unrivalled', 'block',
    'No unverifiable superiority, ranking, or comparison to other CAs/firms.'),
  ('cr-03', 'fees_pricing', 'free consultation|at the lowest fees|₹\\s?\\d|discount', 'block',
    'No fee figures, discounts, or "free service" framing.'),
  ('cr-04', 'awards_certifications', 'award-winning|iso \\d|tier \\d firm|certified by|graded', 'block',
    'No mention of awards, ISO/other certification, or third-party grading or ranking.'),
  ('cr-05', 'media_institute_association', 'as featured in|special invitee|empanelled with', 'block',
    'No claims of media features, or of special association with ICAI or Government bodies.'),
  ('cr-06', 'csr_self_promotion', 'we proudly donated|our csr initiative|we donated', 'block',
    'No CSR/donation/social-activity mentions used for image-building.'),
  ('cr-07', 'direct_solicitation', 'contact us for|hire us|book your consultation|book now', 'block',
    'No explicit invitation to hire/engage framed as an advertisement, as distinct from general availability-to-help framing.'),
  ('cr-08', 'non_ca_business_firewall', 'CA prefix/practice mentioned alongside a configured non-CA venture name', 'block',
    'Flag if a post uses the "CA" designation while also promoting a venture listed in the user''s other_ventures field.'),
  ('cr-09', 'push_mode_exclusive_service', 'exclusive-topic content repurposed to a push channel (WhatsApp/email)', 'warn',
    'Push-mode distribution (broadcast/bulk) is not extended to CA-exclusive services (e.g. statutory/tax audit, assurance) even under the 2026 liberalisation. Advisory only — the tool cannot block what a user does after copying text.'),
  ('cr-10', 'dignity', 'profanity, inflammatory language, or personal attacks', 'block',
    'Flag derogatory, sensational, or undignified tone.');

-- ── Starter concept-explainer seed list (illustrative, admin should expand) ──────────

INSERT OR IGNORE INTO concepts (id, topic_key, title, prompt_seed) VALUES
  ('cn-01', 'direct_tax', 'Explain Section 43B(h)', 'Explain what Section 43B(h) of the Income Tax Act requires regarding payments to micro and small enterprises, and why timely payment matters for deduction eligibility.'),
  ('cn-02', 'direct_tax', 'What changed in the new TDS rules', 'Summarize the most recent changes to TDS provisions relevant to small businesses and individual taxpayers.'),
  ('cn-03', 'gst', 'GST input tax credit — common mistakes', 'Explain frequent errors businesses make when claiming input tax credit under GST and how to avoid them.'),
  ('cn-04', 'gst', 'E-invoicing threshold explained', 'Explain who is required to generate e-invoices under GST and the current turnover threshold.'),
  ('cn-05', 'company_law', 'What is a DIN and who needs one', 'Explain Director Identification Number requirements under the Companies Act.'),
  ('cn-06', 'audit_assurance', 'What a tax audit actually checks', 'Explain the scope and purpose of a tax audit under Section 44AB, in plain language, without referencing any specific client engagement.'),
  ('cn-07', 'rbi_banking', 'FEMA compliance for a first-time exporter', 'Explain the basic FEMA compliance steps a business must follow when it starts exporting.'),
  ('cn-08', 'ind_as', 'Ind AS 115 — revenue recognition basics', 'Explain the five-step revenue recognition model under Ind AS 115 in plain language.');

-- ── Starter statutory deadline calendar ──────────────────────────────────────────────
-- next_due_date values below are the next real occurrence as of this seed's authoring date
-- (2026-07-08), computed from each row's recurrence_rule — not a live feed (PRD §8.12), so
-- these will go stale as each date passes. The admin deadline-calendar editor (PRD §8.11) is
-- the intended place to roll these forward; dl-09/dl-10 (AGM-relative ROC filings) don't have
-- a fixed calendar date at all since they depend on each company's actual AGM date — the value
-- below assumes a representative 30 September AGM (the common case for a 31 March year-end)
-- and should be treated as a placeholder to correct per-company, same as v1's original caveat.
INSERT OR IGNORE INTO deadlines_calendar (id, title, category, recurrence_rule, next_due_date, reminder_days_before) VALUES
  ('dl-01', 'GSTR-3B filing', 'gst', 'monthly, by the 20th', '2026-07-20', 7),
  ('dl-02', 'GSTR-1 filing', 'gst', 'monthly, by the 11th', '2026-07-11', 5),
  ('dl-03', 'TDS payment', 'direct_tax', 'monthly, by the 7th of the following month', '2026-08-07', 5),
  ('dl-04', 'TDS return (24Q/26Q) filing', 'direct_tax', 'quarterly, by the 31st of the month following quarter end', '2026-07-31', 10),
  ('dl-05', 'Advance tax installment', 'direct_tax', 'quarterly, 15 Jun / 15 Sep / 15 Dec / 15 Mar', '2026-09-15', 10),
  ('dl-06', 'ITR filing (non-audit cases)', 'direct_tax', 'annual, 31 July', '2026-07-31', 21),
  ('dl-07', 'Tax audit report filing (Form 3CA/3CB-3CD)', 'audit_assurance', 'annual, 30 September', '2026-09-30', 21),
  ('dl-08', 'ITR filing (audit cases)', 'direct_tax', 'annual, 31 October', '2026-10-31', 21),
  ('dl-09', 'ROC AOC-4 filing', 'company_law', 'annual, within 30 days of AGM', '2026-10-30', 14),
  ('dl-10', 'ROC MGT-7 filing', 'company_law', 'annual, within 60 days of AGM', '2026-11-29', 14);
