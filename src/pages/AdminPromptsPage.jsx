import React, { useCallback, useEffect, useState } from 'react';
import * as adminApi from '../api/admin.js';
import { Card } from '../components/common/Card.jsx';
import { Button } from '../components/common/Button.jsx';
import { TextArea } from '../components/common/TextArea.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { PageSpinner } from '../components/common/Spinner.jsx';
import { PROMPT_LABELS } from '../constants/promptLabels.js';

export function AdminPromptsPage() {
  const [prompts, setPrompts] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [error, setError] = useState(null);
  const [savingKey, setSavingKey] = useState(null);

  const load = useCallback(async () => {
    const { prompts: rows } = await adminApi.getPrompts();
    setPrompts(rows);
    setDrafts(Object.fromEntries(rows.map((p) => [p.key, p.value])));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave(key) {
    setError(null);
    setSavingKey(key);
    try {
      await adminApi.setPrompt(key, drafts[key]);
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setSavingKey(null);
    }
  }

  if (!prompts) return <PageSpinner />;

  return (
    <Card>
      <h3 style={{ marginBottom: 'var(--space-3)' }}>System prompts</h3>
      <p className="field-hint" style={{ marginBottom: 'var(--space-4)' }}>
        Instance-wide defaults per content type/check. A user can still override any of these
        for themselves in their own Settings.
      </p>
      <ErrorBanner error={error} onDismiss={() => setError(null)} />
      {prompts.map((p) => (
        <div className="topic-block" key={p.key}>
          <div className="topic-block-header">
            <strong>{PROMPT_LABELS[p.key] || p.key}</strong>
            {p.is_override && <Badge tone="warning">customized</Badge>}
          </div>
          <TextArea
            name={p.key}
            rows={4}
            value={drafts[p.key] ?? ''}
            onChange={(e) => setDrafts((d) => ({ ...d, [p.key]: e.target.value }))}
          />
          <Button
            size="sm"
            loading={savingKey === p.key}
            disabled={drafts[p.key] === p.value}
            onClick={() => handleSave(p.key)}
          >
            Save
          </Button>
        </div>
      ))}
    </Card>
  );
}
