import React, { useCallback, useEffect, useState } from 'react';
import * as adminApi from '../api/admin.js';
import { Card } from '../components/common/Card.jsx';
import { Button } from '../components/common/Button.jsx';
import { Input } from '../components/common/Input.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { PageSpinner } from '../components/common/Spinner.jsx';

const BLANK_DEADLINE = { title: '', category: '', recurrence_rule: '', next_due_date: '', reminder_days_before: 7 };

export function AdminDeadlinesPage() {
  const [deadlines, setDeadlines] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [newDeadline, setNewDeadline] = useState(BLANK_DEADLINE);

  const load = useCallback(async () => {
    const { deadlines: rows } = await adminApi.getDeadlines();
    setDeadlines(rows);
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

  function handleUpdateDate(deadline, next_due_date) {
    withBusy(() => adminApi.updateDeadline(deadline.id, { next_due_date: next_due_date || null }));
  }

  function handleDelete(deadline) {
    withBusy(() => adminApi.deleteDeadline(deadline.id));
  }

  function handleAdd(e) {
    e.preventDefault();
    if (!newDeadline.title.trim() || !newDeadline.recurrence_rule.trim()) return;
    withBusy(async () => {
      await adminApi.createDeadline({
        ...newDeadline,
        next_due_date: newDeadline.next_due_date || null,
        reminder_days_before: Number(newDeadline.reminder_days_before) || 7,
      });
      setNewDeadline(BLANK_DEADLINE);
    });
  }

  if (!deadlines) return <PageSpinner />;

  return (
    <Card>
      <h3 style={{ marginBottom: 'var(--space-3)' }}>Statutory deadline calendar</h3>
      <p className="field-hint" style={{ marginBottom: 'var(--space-4)' }}>
        A static, editable table, not a live feed (PRD §8.12) — roll next_due_date forward as
        each deadline passes so reminder posts keep surfacing.
      </p>
      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      {deadlines.map((d) => (
        <div className="topic-block" key={d.id}>
          <div className="topic-block-header">
            <div>
              <strong>{d.title}</strong>
              <div className="field-hint">
                {d.category || 'uncategorized'} — {d.recurrence_rule} — reminds {d.reminder_days_before}d before
              </div>
            </div>
            <div className="chip-list">
              <Input
                name={`next-due-${d.id}`}
                type="date"
                defaultValue={d.next_due_date || ''}
                onBlur={(e) => e.target.value !== (d.next_due_date || '') && handleUpdateDate(d, e.target.value)}
                disabled={busy}
              />
              <Button size="sm" variant="danger" disabled={busy} onClick={() => handleDelete(d)}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      ))}

      <form className="topic-block" onSubmit={handleAdd}>
        <strong>Add a deadline</strong>
        <div style={{ marginTop: 'var(--space-2)' }}>
          <Input
            name="new-deadline-title"
            placeholder="Title (e.g. GSTR-3B filing)"
            value={newDeadline.title}
            onChange={(e) => setNewDeadline((d) => ({ ...d, title: e.target.value }))}
          />
          <Input
            name="new-deadline-category"
            placeholder="Category / topic key (e.g. gst)"
            value={newDeadline.category}
            onChange={(e) => setNewDeadline((d) => ({ ...d, category: e.target.value }))}
          />
          <Input
            name="new-deadline-recurrence"
            placeholder="Recurrence rule (e.g. monthly, by the 20th)"
            value={newDeadline.recurrence_rule}
            onChange={(e) => setNewDeadline((d) => ({ ...d, recurrence_rule: e.target.value }))}
          />
          <Input
            name="new-deadline-next-due"
            type="date"
            label="Next due date"
            value={newDeadline.next_due_date}
            onChange={(e) => setNewDeadline((d) => ({ ...d, next_due_date: e.target.value }))}
          />
          <Input
            name="new-deadline-reminder-days"
            type="number"
            min="1"
            label="Reminder days before"
            value={newDeadline.reminder_days_before}
            onChange={(e) => setNewDeadline((d) => ({ ...d, reminder_days_before: e.target.value }))}
          />
          <Button size="sm" type="submit" loading={busy}>
            Add deadline
          </Button>
        </div>
      </form>
    </Card>
  );
}
