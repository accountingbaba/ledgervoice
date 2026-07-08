import React from 'react';

export function Badge({ tone = 'neutral', children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

// Maps the fixed enum/flag values returned by the API to a visual tone, so the same value
// always renders the same color across ScoreRow, DraftHeader, IcaiNotesList, PersonaPanel, etc.
const TONE_MAP = {
  Clean: 'success',
  Flagged: 'danger',
  draft: 'neutral',
  reviewed: 'warning',
  approved: 'success',
  new: 'neutral',
  drafted: 'warning',
  dismissed: 'neutral',
  block: 'danger',
  warn: 'warning',
  post_as_is: 'success',
  post_with_one_change: 'warning',
  rewrite_required: 'danger',
  unavailable: 'neutral',
  exclusive: 'warning',
  non_exclusive: 'neutral',
};

export function toneFor(value) {
  return TONE_MAP[value] || 'neutral';
}

export function StatusBadge({ value, label }) {
  if (!value) return null;
  return <Badge tone={toneFor(value)}>{label || value.replace(/_/g, ' ')}</Badge>;
}
