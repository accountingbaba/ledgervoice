import React from 'react';
import { Button } from '../common/Button.jsx';
import { ErrorBanner } from '../common/ErrorBanner.jsx';

export function RepurposeAction({ draft, loading, error, onRepurpose }) {
  const alreadyRepurposed = !!draft.instagram_post;

  return (
    <div>
      <ErrorBanner error={error} />
      <Button onClick={onRepurpose} loading={loading} disabled={!draft.base_post}>
        {alreadyRepurposed ? 'Regenerate repurposed versions' : 'Repurpose'}
      </Button>
    </div>
  );
}
