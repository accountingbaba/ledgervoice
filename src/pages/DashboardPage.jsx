import React, { useCallback, useEffect, useState } from 'react';
import * as contentApi from '../api/content.js';
import { RunNowButton } from '../components/dashboard/RunNowButton.jsx';
import { ContentGroup } from '../components/dashboard/ContentGroup.jsx';
import { KeyStatusChecklist } from '../components/dashboard/KeyStatusChecklist.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { PageSpinner } from '../components/common/Spinner.jsx';

const TYPES = ['news', 'concept', 'deadline'];

export function DashboardPage() {
  const [items, setItems] = useState(null);

  const load = useCallback(async () => {
    const { content_items } = await contentApi.getContent({ status: 'new' });
    setItems(content_items);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function handleDismissed(id) {
    setItems((current) => current.filter((i) => i.id !== id));
  }

  return (
    <div>
      <div className="dashboard-toolbar">
        <div>
          <h1>Dashboard</h1>
          <p>Today's surfaced content, ready to draft.</p>
        </div>
        <RunNowButton onDone={load} />
      </div>

      <KeyStatusChecklist />

      <div style={{ marginTop: 'var(--space-5)' }}>
        {items === null ? (
          <PageSpinner />
        ) : items.length === 0 ? (
          <EmptyState
            title="Nothing surfaced yet"
            body="Run research to pull in fresh news, concepts, and upcoming deadlines."
          />
        ) : (
          TYPES.map((type) => (
            <ContentGroup
              key={type}
              type={type}
              items={items.filter((i) => i.type === type)}
              onDismissed={handleDismissed}
            />
          ))
        )}
      </div>
    </div>
  );
}
