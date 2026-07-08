import React, { useCallback, useEffect, useState } from 'react';
import * as draftsApi from '../../api/drafts.js';
import { Button } from '../common/Button.jsx';
import { Input } from '../common/Input.jsx';
import { TextArea } from '../common/TextArea.jsx';
import { ErrorBanner } from '../common/ErrorBanner.jsx';

const BLANK_ENTRY = { platform: 'linkedin', likes: '', comments: '', reposts: '', impressions: '', notes: '' };

// Manual performance logging (PRD §7.4 step 5, §8.10) — only meaningful once a draft is
// approved/published, so DraftWorkspacePage only renders this card in that state.
export function PerformancePanel({ draftId }) {
  const [entries, setEntries] = useState(null);
  const [form, setForm] = useState(BLANK_ENTRY);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { entries: rows } = await draftsApi.getPerformanceLog(draftId);
    setEntries(rows);
  }, [draftId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await draftsApi.logPerformance(draftId, form);
      setForm(BLANK_ENTRY);
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      {entries === null ? null : entries.length === 0 ? (
        <p className="field-hint">No performance logged yet.</p>
      ) : (
        entries.map((entry) => (
          <div className="source-row" key={entry.id}>
            <span className="domain">
              {entry.platform} — {entry.likes} likes, {entry.comments} comments, {entry.reposts} reposts,{' '}
              {entry.impressions} impressions
              {entry.notes ? ` — ${entry.notes}` : ''}
            </span>
            <span className="field-hint">{new Date(entry.logged_at).toLocaleDateString()}</span>
          </div>
        ))
      )}

      <form className="add-source-row" style={{ flexWrap: 'wrap' }} onSubmit={handleSubmit}>
        <Input
          name="perf-platform"
          placeholder="Platform"
          value={form.platform}
          onChange={(e) => setForm((f) => ({ ...f, platform: e.target.value }))}
        />
        <Input
          name="perf-likes"
          type="number"
          min="0"
          placeholder="Likes"
          value={form.likes}
          onChange={(e) => setForm((f) => ({ ...f, likes: e.target.value }))}
        />
        <Input
          name="perf-comments"
          type="number"
          min="0"
          placeholder="Comments"
          value={form.comments}
          onChange={(e) => setForm((f) => ({ ...f, comments: e.target.value }))}
        />
        <Input
          name="perf-reposts"
          type="number"
          min="0"
          placeholder="Reposts"
          value={form.reposts}
          onChange={(e) => setForm((f) => ({ ...f, reposts: e.target.value }))}
        />
        <Input
          name="perf-impressions"
          type="number"
          min="0"
          placeholder="Impressions"
          value={form.impressions}
          onChange={(e) => setForm((f) => ({ ...f, impressions: e.target.value }))}
        />
        <TextArea
          name="perf-notes"
          placeholder="Notes (optional)"
          rows={1}
          value={form.notes}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
        />
        <Button size="sm" type="submit" loading={saving}>
          Log entry
        </Button>
      </form>
    </div>
  );
}
