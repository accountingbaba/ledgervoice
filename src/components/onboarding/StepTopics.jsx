import React from 'react';
import { Button } from '../common/Button.jsx';
import { TopicList } from '../settings/TopicList.jsx';

export function StepTopics({ onFinish, onBack }) {
  return (
    <div>
      <p style={{ marginBottom: 'var(--space-4)', color: 'var(--color-neutral-600)' }}>
        Pick the practice areas you want LedgerVoice to research daily. You can add custom sources
        later in Settings.
      </p>
      <TopicList mode="compact" />
      <div className="onboarding-actions">
        <Button variant="secondary" onClick={onBack}>
          Back
        </Button>
        <Button onClick={onFinish}>Finish setup</Button>
      </div>
    </div>
  );
}
