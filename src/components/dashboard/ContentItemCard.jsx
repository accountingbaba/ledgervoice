import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../common/Card.jsx';
import { Button } from '../common/Button.jsx';
import { ErrorBanner } from '../common/ErrorBanner.jsx';
import * as draftsApi from '../../api/drafts.js';
import * as contentApi from '../../api/content.js';

export function ContentItemCard({ item, onDismissed }) {
  const navigate = useNavigate();
  const [generating, setGenerating] = useState(false);
  const [dismissing, setDismissing] = useState(false);
  const [error, setError] = useState(null);

  async function handleGenerate() {
    setGenerating(true);
    setError(null);
    try {
      const { draft } = await draftsApi.createDraft(item.id);
      navigate(`/drafts/${draft.id}`);
    } catch (err) {
      setError(err);
    } finally {
      setGenerating(false);
    }
  }

  async function handleDismiss() {
    setDismissing(true);
    setError(null);
    try {
      await contentApi.setContentStatus(item.id, 'dismissed');
      onDismissed?.(item.id);
    } catch (err) {
      setError(err);
    } finally {
      setDismissing(false);
    }
  }

  return (
    <Card className="content-item-card">
      <div className="body">
        <strong>{item.label}</strong>
        {item.summary && <p style={{ marginTop: 'var(--space-1)' }}>{item.summary}</p>}
        <div className="meta">
          Surfaced {new Date(item.surfaced_at).toLocaleDateString()}
          {item.source_ref && item.type === 'news' ? ` · ${item.source_ref}` : ''}
        </div>
        {error && <ErrorBanner error={error} onDismiss={() => setError(null)} />}
      </div>
      <div className="actions">
        <Button size="sm" variant="secondary" onClick={handleDismiss} loading={dismissing}>
          Dismiss
        </Button>
        <Button size="sm" onClick={handleGenerate} loading={generating}>
          Generate Draft
        </Button>
      </div>
    </Card>
  );
}
