import React, { useState } from 'react';
import { TextArea } from '../common/TextArea.jsx';
import { Button } from '../common/Button.jsx';
import { ErrorBanner } from '../common/ErrorBanner.jsx';

export function EditBox({ draft, loading, error, onEdit }) {
  const [instruction, setInstruction] = useState('');
  const locked = draft.status === 'approved';

  async function handleSubmit(e) {
    e.preventDefault();
    if (!instruction.trim()) return;
    await onEdit(instruction.trim());
    setInstruction('');
  }

  if (locked) {
    return (
      <p className="field-hint">
        This draft is approved and locked — edits are no longer possible.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <ErrorBanner error={error} />
      <div className="edit-box-row">
        <TextArea
          name="instruction"
          placeholder="e.g. Make the tone more formal, or shorten to 100 words"
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          rows={2}
        />
        <Button type="submit" loading={loading} disabled={!instruction.trim()}>
          Apply edit
        </Button>
      </div>
    </form>
  );
}
