import React, { useState } from 'react';
import { Button } from '../common/Button.jsx';
import { ErrorBanner } from '../common/ErrorBanner.jsx';
import * as contentApi from '../../api/content.js';

export function RunNowButton({ onDone }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [summary, setSummary] = useState(null);

  async function handleRun() {
    setLoading(true);
    setError(null);
    setSummary(null);
    try {
      const result = await contentApi.runNow();
      setSummary(result);
      onDone?.();
    } catch (err) {
      setError(
        err.status === 429
          ? { message: "You've hit the hourly limit for research runs — try again soon." }
          : err
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <Button onClick={handleRun} loading={loading}>
        Run Now
      </Button>
      {summary && (
        <p className="field-hint" style={{ marginTop: 'var(--space-2)' }}>
          Surfaced {summary.news_surfaced} news, {summary.concepts_surfaced} concept
          {summary.concepts_surfaced === 1 ? '' : 's'}, {summary.deadlines_surfaced} deadline
          {summary.deadlines_surfaced === 1 ? '' : 's'}.
        </p>
      )}
      {error && <ErrorBanner error={error} onDismiss={() => setError(null)} />}
    </div>
  );
}
