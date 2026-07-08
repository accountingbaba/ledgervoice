import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../common/Button.jsx';
import { ErrorBanner } from '../common/ErrorBanner.jsx';
import { EmptyState } from '../common/EmptyState.jsx';

export function ImagePanel({ draft, loading, error, cacheBust, onGenerate }) {
  const hasImage = !!draft.image_r2_key;

  return (
    <div className="image-panel">
      {error && (
        <ErrorBanner error={error}>
          {error.message}{' '}
          {error.status === 400 && /image/i.test(error.message) && (
            <Link to="/settings/keys">Check your image provider key</Link>
          )}
        </ErrorBanner>
      )}
      {hasImage ? (
        <img src={`/api/drafts/${draft.id}/image?v=${cacheBust}`} alt="Generated post visual" />
      ) : (
        !error && <EmptyState title="No image yet" body="Generate a ready-to-post image with your headline and logo composited in." />
      )}
      <div className="image-panel-actions">
        <Button onClick={onGenerate} loading={loading} disabled={!draft.base_post}>
          {hasImage ? 'Regenerate image' : 'Generate image'}
        </Button>
      </div>
    </div>
  );
}
