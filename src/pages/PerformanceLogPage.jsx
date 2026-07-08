import React, { useCallback, useEffect, useState } from 'react';
import * as draftsApi from '../api/drafts.js';
import { PerformanceLogItem } from '../components/history/PerformanceLogItem.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { PageSpinner } from '../components/common/Spinner.jsx';
import { Card } from '../components/common/Card.jsx';

// PRD §7.6 — a dedicated screen for manual metric entry across every published (approved)
// post, distinct from the per-draft panel on the Draft Workspace.
export function PerformanceLogPage() {
  const [drafts, setDrafts] = useState(null);

  const load = useCallback(async () => {
    const { drafts: fetched } = await draftsApi.getDrafts({ status: 'approved' });
    setDrafts(fetched);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Performance log</h1>
          <p>Log engagement metrics for your published posts, for your own tracking.</p>
        </div>
      </div>

      <Card>
        {drafts === null ? (
          <PageSpinner />
        ) : drafts.length === 0 ? (
          <EmptyState
            title="No published posts yet"
            body="Approve a draft from the Draft Workspace to start logging its performance here."
          />
        ) : (
          drafts.map((draft) => <PerformanceLogItem key={draft.id} draft={draft} />)
        )}
      </Card>
    </div>
  );
}
