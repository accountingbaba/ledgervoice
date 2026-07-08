import React from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../common/Badge.jsx';

const TYPE_LABELS = { news: 'News', concept: 'Concept', deadline: 'Deadline' };

export function DraftListItem({ draft }) {
  return (
    <div className="draft-list-item">
      <div>
        <Link to={`/drafts/${draft.id}`}>
          <strong>{TYPE_LABELS[draft.content_type] || draft.content_type}</strong>
        </Link>
        <div className="snippet">{draft.base_post}</div>
      </div>
      <div className="meta">
        <StatusBadge value={draft.status} />
        {draft.icai_flag === 'Flagged' && <StatusBadge value="Flagged" label="ICAI flagged" />}
        <span className="field-hint">{new Date(draft.created_at).toLocaleDateString()}</span>
      </div>
    </div>
  );
}
