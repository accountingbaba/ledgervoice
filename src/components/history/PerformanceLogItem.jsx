import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../common/Button.jsx';
import { PerformancePanel } from '../draft/PerformancePanel.jsx';

const TYPE_LABELS = { news: 'News', concept: 'Concept', deadline: 'Deadline' };

// One row per approved/published draft on the Performance Log screen (PRD §7.6) — expands
// in place to the same PerformancePanel used on the Draft Workspace, so logging metrics
// doesn't require navigating away from the list.
export function PerformanceLogItem({ draft }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="draft-list-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
      <div className="draft-list-item" style={{ padding: 0 }}>
        <div>
          <Link to={`/drafts/${draft.id}`}>
            <strong>{TYPE_LABELS[draft.content_type] || draft.content_type}</strong>
          </Link>
          <div className="snippet">{draft.base_post}</div>
        </div>
        <div className="meta">
          <span className="field-hint">
            Approved {draft.approved_at ? new Date(draft.approved_at).toLocaleDateString() : '—'}
          </span>
          <Button size="sm" variant="secondary" onClick={() => setExpanded((e) => !e)}>
            {expanded ? 'Hide' : 'Log performance'}
          </Button>
        </div>
      </div>
      {expanded && (
        <div style={{ marginTop: 'var(--space-3)' }}>
          <PerformancePanel draftId={draft.id} />
        </div>
      )}
    </div>
  );
}
