import React from 'react';
import { StatusBadge } from '../common/Badge.jsx';
import { DraftActions } from './DraftActions.jsx';

const TYPE_LABELS = { news: 'News commentary', concept: 'Concept explainer', deadline: 'Deadline reminder' };

export function DraftHeader({ draft, actionState, onApprove, onDelete }) {
  return (
    <div className="draft-header">
      <div>
        <h1>{TYPE_LABELS[draft.content_type] || draft.content_type}</h1>
        <div className="badges">
          <StatusBadge value={draft.status} />
          <span className="field-hint">Created {new Date(draft.created_at).toLocaleString()}</span>
          {draft.approved_at && (
            <span className="field-hint">· Approved {new Date(draft.approved_at).toLocaleString()}</span>
          )}
        </div>
      </div>
      <DraftActions draft={draft} actionState={actionState} onApprove={onApprove} onDelete={onDelete} />
    </div>
  );
}
