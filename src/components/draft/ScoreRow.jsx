import React from 'react';
import { ScorePill } from '../common/ScorePill.jsx';
import { Badge, toneFor } from '../common/Badge.jsx';

export function ScoreRow({ draft }) {
  return (
    <div className="score-row">
      <ScorePill value={draft.seo_score} label="SEO" />
      <ScorePill value={draft.aeo_score} label="AEO" />
      <div className="score-pill">
        <span className="score-pill-value" style={{ fontSize: 'var(--text-sm)' }}>
          <Badge tone={toneFor(draft.plagiarism_flag)}>{draft.plagiarism_flag || '—'}</Badge>
        </span>
        <span className="score-pill-label">Plagiarism</span>
      </div>
      <div className="score-pill">
        <span className="score-pill-value" style={{ fontSize: 'var(--text-sm)' }}>
          <Badge tone={toneFor(draft.icai_flag)}>{draft.icai_flag || '—'}</Badge>
        </span>
        <span className="score-pill-label">ICAI compliance</span>
      </div>
    </div>
  );
}
