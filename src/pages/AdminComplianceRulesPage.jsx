import React, { useCallback, useEffect, useState } from 'react';
import * as adminApi from '../api/admin.js';
import { Card } from '../components/common/Card.jsx';
import { Button } from '../components/common/Button.jsx';
import { Input } from '../components/common/Input.jsx';
import { Select } from '../components/common/Select.jsx';
import { TextArea } from '../components/common/TextArea.jsx';
import { StatusBadge } from '../components/common/Badge.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { PageSpinner } from '../components/common/Spinner.jsx';

const BLANK_RULE = { category: '', pattern: '', severity: 'block', guidance_note: '' };

export function AdminComplianceRulesPage() {
  const [rules, setRules] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [newRule, setNewRule] = useState(BLANK_RULE);

  const load = useCallback(async () => {
    const { compliance_rules } = await adminApi.getComplianceRules();
    setRules(compliance_rules);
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

  function handleUpdate(rule, field, value) {
    withBusy(() => adminApi.updateComplianceRule(rule.id, { [field]: value }));
  }

  function handleDelete(rule) {
    withBusy(() => adminApi.deleteComplianceRule(rule.id));
  }

  function handleAdd(e) {
    e.preventDefault();
    if (!newRule.category.trim() || !newRule.pattern.trim()) return;
    withBusy(async () => {
      await adminApi.createComplianceRule(newRule);
      setNewRule(BLANK_RULE);
    });
  }

  if (!rules) return <PageSpinner />;

  return (
    <Card>
      <h3 style={{ marginBottom: 'var(--space-3)' }}>ICAI compliance ruleset</h3>
      <p className="field-hint" style={{ marginBottom: 'var(--space-4)' }}>
        Instance-wide, admin-managed — this is the ruleset flagged automatically on every
        generated draft (PRD §8.7.1). Advisory only, not a compliance guarantee.
      </p>
      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      {rules.map((rule) => (
        <div className="topic-block" key={rule.id}>
          <div className="topic-block-header">
            <strong>{rule.category}</strong>
            <div className="chip-list">
              <StatusBadge value={rule.severity} />
              <Select
                name={`severity-${rule.id}`}
                value={rule.severity}
                disabled={busy}
                onChange={(e) => handleUpdate(rule, 'severity', e.target.value)}
              >
                <option value="block">Block</option>
                <option value="warn">Warn</option>
              </Select>
              <Button size="sm" variant="danger" disabled={busy} onClick={() => handleDelete(rule)}>
                Delete
              </Button>
            </div>
          </div>
          <p className="field-hint">Pattern: {rule.pattern}</p>
          {rule.guidance_note && <p className="field-hint">{rule.guidance_note}</p>}
        </div>
      ))}

      <form className="topic-block" onSubmit={handleAdd}>
        <strong>Add a rule</strong>
        <div style={{ marginTop: 'var(--space-2)' }}>
          <Input
            name="new-rule-category"
            placeholder="Category (e.g. fees_pricing)"
            value={newRule.category}
            onChange={(e) => setNewRule((r) => ({ ...r, category: e.target.value }))}
          />
          <Input
            name="new-rule-pattern"
            placeholder="Pattern / trigger description"
            value={newRule.pattern}
            onChange={(e) => setNewRule((r) => ({ ...r, pattern: e.target.value }))}
          />
          <Select
            name="new-rule-severity"
            value={newRule.severity}
            onChange={(e) => setNewRule((r) => ({ ...r, severity: e.target.value }))}
          >
            <option value="block">Block</option>
            <option value="warn">Warn</option>
          </Select>
          <TextArea
            name="new-rule-guidance"
            placeholder="Guidance note shown to the user when this rule flags a draft"
            rows={2}
            value={newRule.guidance_note}
            onChange={(e) => setNewRule((r) => ({ ...r, guidance_note: e.target.value }))}
          />
          <Button size="sm" type="submit" loading={busy}>
            Add rule
          </Button>
        </div>
      </form>
    </Card>
  );
}
