import React, { useState } from 'react';
import { Button } from '../common/Button.jsx';
import { Input } from '../common/Input.jsx';
import { ErrorBanner } from '../common/ErrorBanner.jsx';

// One row for a single API key provider — used both in the onboarding wizard (subset of
// providers) and the full Settings > API Keys page (all providers).
export function KeyForm({ providerDef, existingKey, onSave, onDelete, disabled = false }) {
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(!existingKey);

  async function handleSave() {
    setError(null);
    setSaving(true);
    try {
      await onSave(providerDef.value, value);
      setValue('');
      setEditing(false);
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setError(null);
    setDeleting(true);
    try {
      await onDelete(providerDef.value);
      setEditing(true);
    } catch (err) {
      setError(err);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="key-row">
      <div className="info">
        <div className="provider-name">{providerDef.label}</div>
        {existingKey ? (
          <div className="last4">Saved · {existingKey.last4}</div>
        ) : (
          <div className="field-hint">Not configured</div>
        )}
        {error && <ErrorBanner error={error} />}
      </div>
      {disabled ? (
        <span className="field-hint">Admin only</span>
      ) : editing ? (
        <div className="input-group">
          <Input
            name={`key-${providerDef.value}`}
            placeholder={`Paste your ${providerDef.label} key`}
            type="password"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <Button size="sm" onClick={handleSave} loading={saving} disabled={value.trim().length < 4}>
            Save
          </Button>
          {existingKey && (
            <Button size="sm" variant="secondary" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          )}
        </div>
      ) : (
        <div className="input-group">
          <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
            Update
          </Button>
          <Button size="sm" variant="danger" onClick={handleDelete} loading={deleting}>
            Remove
          </Button>
        </div>
      )}
    </div>
  );
}
