import React from 'react';
import { Card } from '../components/common/Card.jsx';
import { TopicList } from '../components/settings/TopicList.jsx';

export function SettingsTopicsPage() {
  return (
    <Card>
      <h3 style={{ marginBottom: 'var(--space-3)' }}>Topics &amp; sources</h3>
      <TopicList mode="full" />
    </Card>
  );
}
