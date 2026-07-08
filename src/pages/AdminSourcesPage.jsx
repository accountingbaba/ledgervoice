import React, { useCallback, useEffect, useState } from 'react';
import * as adminApi from '../api/admin.js';
import { Card } from '../components/common/Card.jsx';
import { Button } from '../components/common/Button.jsx';
import { Input } from '../components/common/Input.jsx';
import { Select } from '../components/common/Select.jsx';
import { StatusBadge } from '../components/common/Badge.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { PageSpinner } from '../components/common/Spinner.jsx';

export function AdminSourcesPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [newTopic, setNewTopic] = useState({ key: '', label: '', exclusivity: 'non_exclusive' });
  const [newSourceDomain, setNewSourceDomain] = useState({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const result = await adminApi.getSources();
    setData(result);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function withBusy(fn) {
    setError(null);
    setBusy(true);
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  function handleAddTopic(e) {
    e.preventDefault();
    if (!newTopic.key.trim() || !newTopic.label.trim()) return;
    withBusy(async () => {
      await adminApi.createTopic(newTopic.key.trim(), newTopic.label.trim(), newTopic.exclusivity);
      setNewTopic({ key: '', label: '', exclusivity: 'non_exclusive' });
    });
  }

  function handleToggleExclusivity(topic) {
    const next = topic.exclusivity === 'exclusive' ? 'non_exclusive' : 'exclusive';
    withBusy(() => adminApi.updateTopic(topic.key, { exclusivity: next }));
  }

  function handleDeleteTopic(topic) {
    withBusy(() => adminApi.deleteTopic(topic.key));
  }

  function handleAddSource(topicKey) {
    const domain = (newSourceDomain[topicKey] || '').trim();
    if (!domain) return;
    withBusy(async () => {
      await adminApi.createCuratedSource(topicKey, domain, null);
      setNewSourceDomain((d) => ({ ...d, [topicKey]: '' }));
    });
  }

  function handleDeleteSource(source) {
    withBusy(() => adminApi.deleteCuratedSource(source.id));
  }

  if (!data) return <PageSpinner />;

  return (
    <Card>
      <h3 style={{ marginBottom: 'var(--space-3)' }}>Topics &amp; curated sources</h3>
      <p className="field-hint" style={{ marginBottom: 'var(--space-4)' }}>
        Instance-wide defaults shown to every user during onboarding/topic selection — distinct
        from a user's own enabled/custom sources in their Settings.
      </p>
      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      {data.topics.map((topic) => {
        const sources = data.curated_sources.filter((s) => s.topic_key === topic.key);
        return (
          <div className="topic-block" key={topic.key}>
            <div className="topic-block-header">
              <div>
                <strong>{topic.label}</strong>{' '}
                <StatusBadge value={topic.exclusivity} label={topic.exclusivity.replace('_', '-')} />
                <div className="field-hint">{topic.key}</div>
              </div>
              <div className="chip-list">
                <Button size="sm" variant="secondary" disabled={busy} onClick={() => handleToggleExclusivity(topic)}>
                  Mark {topic.exclusivity === 'exclusive' ? 'non-exclusive' : 'exclusive'}
                </Button>
                <Button size="sm" variant="danger" disabled={busy} onClick={() => handleDeleteTopic(topic)}>
                  Delete topic
                </Button>
              </div>
            </div>

            {sources.map((source) => (
              <div className="source-row" key={source.id}>
                <span className="domain">{source.domain}</span>
                <Button size="sm" variant="danger" disabled={busy} onClick={() => handleDeleteSource(source)}>
                  Remove
                </Button>
              </div>
            ))}
            <div className="add-source-row">
              <Input
                name={`new-source-${topic.key}`}
                placeholder="Add a curated source domain"
                value={newSourceDomain[topic.key] || ''}
                onChange={(e) => setNewSourceDomain((d) => ({ ...d, [topic.key]: e.target.value }))}
              />
              <Button size="sm" disabled={busy} onClick={() => handleAddSource(topic.key)}>
                Add
              </Button>
            </div>
          </div>
        );
      })}

      <form className="topic-block" onSubmit={handleAddTopic}>
        <strong>Add a topic</strong>
        <div className="add-source-row" style={{ marginTop: 'var(--space-2)' }}>
          <Input
            name="new-topic-key"
            placeholder="key (e.g. gst)"
            value={newTopic.key}
            onChange={(e) => setNewTopic((t) => ({ ...t, key: e.target.value }))}
          />
          <Input
            name="new-topic-label"
            placeholder="Label (e.g. GST)"
            value={newTopic.label}
            onChange={(e) => setNewTopic((t) => ({ ...t, label: e.target.value }))}
          />
          <Select
            name="new-topic-exclusivity"
            value={newTopic.exclusivity}
            onChange={(e) => setNewTopic((t) => ({ ...t, exclusivity: e.target.value }))}
          >
            <option value="non_exclusive">Non-exclusive</option>
            <option value="exclusive">Exclusive</option>
          </Select>
          <Button size="sm" type="submit" loading={busy}>
            Add topic
          </Button>
        </div>
      </form>
    </Card>
  );
}
