import React, { useCallback, useEffect, useState } from 'react';
import * as draftsApi from '../api/drafts.js';
import { DraftFilterBar } from '../components/history/DraftFilterBar.jsx';
import { DraftListItem } from '../components/history/DraftListItem.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { PageSpinner } from '../components/common/Spinner.jsx';
import { Card } from '../components/common/Card.jsx';

export function HistoryPage() {
  const [filters, setFilters] = useState({ status: '', contentType: '' });
  const [drafts, setDrafts] = useState(null);

  const load = useCallback(async () => {
    setDrafts(null);
    const { drafts: fetched } = await draftsApi.getDrafts({
      status: filters.status || undefined,
      contentType: filters.contentType || undefined,
    });
    setDrafts(fetched);
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>History</h1>
          <p>Past drafts and approved posts.</p>
        </div>
      </div>

      <DraftFilterBar status={filters.status} contentType={filters.contentType} onChange={setFilters} />

      <Card>
        {drafts === null ? (
          <PageSpinner />
        ) : drafts.length === 0 ? (
          <EmptyState title="No drafts found" body="Try adjusting the filters, or generate a draft from the dashboard." />
        ) : (
          drafts.map((draft) => <DraftListItem key={draft.id} draft={draft} />)
        )}
      </Card>
    </div>
  );
}
