import React, { useCallback, useEffect, useState } from 'react';
import * as promptsApi from '../api/prompts.js';
import { Card } from '../components/common/Card.jsx';
import { Button } from '../components/common/Button.jsx';
import { TextArea } from '../components/common/TextArea.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { PageSpinner } from '../components/common/Spinner.jsx';
import { PROMPT_LABELS } from '../constants/promptLabels.js';

// PRD §7.6 Settings > Prompts (advanced) — a user's own override of the instance-default
// system prompts (functions/lib/prompts.js's resolution order: this user's row > instance
// default > bundled DEFAULT_PROMPTS). Distinct from Admin > Prompts, which sets the
// instance-wide default every other user falls back to.
export function SettingsPromptsPage() {
  const [prompts, setPrompts] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [error, setError] = useState(null);
  const [busyKey, setBusyKey] = useState(null);

  const load = useCallback(async () => {
    const { prompts: rows } = await promptsApi.getPrompts();
    setPrompts(rows);
    setDrafts(Object.fromEntries(rows.map((p) => [p.key, p.value])));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave(key) {
    setError(null);
    setBusyKey(key);
    try {
      await promptsApi.setPrompt(key, drafts[key]);
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setBusyKey(null);
    }
  }

  async function handleReset(key) {
    setError(null);
    setBusyKey(key);
    try {
      await promptsApi.resetPrompt(key);
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setBusyKey(null);
    }
  }

  if (!prompts) return <PageSpinner />;

  return (
    <Card>
      <h3 style={{ marginBottom: 'var(--space-3)' }}>Prompts (advanced)</h3>
      <p className="field-hint" style={{ marginBottom: 'var(--space-4)' }}>
        Override the system prompt used for your own drafts. Leave any of these alone to keep
        using this instance's default.
      </p>
      <ErrorBanner error={error} onDismiss={() => setError(null)} />
      {prompts.map((p) => (
        <div className="topic-block" key={p.key}>
          <div className="topic-block-header">
            <strong>{PROMPT_LABELS[p.key] || p.key}</strong>
            {p.is_override && <Badge tone="warning">your override</Badge>}
          </div>
          <TextArea
            name={p.key}
            rows={4}
            value={drafts[p.key] ?? ''}
            onChange={(e) => setDrafts((d) => ({ ...d, [p.key]: e.target.value }))}
          />
          <div className="chip-list">
            <Button
              size="sm"
              loading={busyKey === p.key}
              disabled={drafts[p.key] === p.value}
              onClick={() => handleSave(p.key)}
            >
              Save
            </Button>
            {p.is_override && (
              <Button size="sm" variant="secondary" loading={busyKey === p.key} onClick={() => handleReset(p.key)}>
                Reset to default
              </Button>
            )}
          </div>
        </div>
      ))}
    </Card>
  );
}
