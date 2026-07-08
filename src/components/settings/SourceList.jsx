import React, { useState } from 'react';
import { Button } from '../common/Button.jsx';
import { Input } from '../common/Input.jsx';
import * as topicsApi from '../../api/topics.js';

export function SourceList({ topicKey, sources, onChange }) {
  const [newUrl, setNewUrl] = useState('');
  const [adding, setAdding] = useState(false);

  async function handleToggle(source) {
    await topicsApi.setSourceEnabled(source.id, !source.enabled);
    onChange();
  }

  async function handleDelete(source) {
    await topicsApi.deleteSource(source.id);
    onChange();
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!newUrl.trim()) return;
    setAdding(true);
    try {
      await topicsApi.addSource(topicKey, newUrl.trim());
      setNewUrl('');
      onChange();
    } finally {
      setAdding(false);
    }
  }

  return (
    <div>
      {sources.map((source) => (
        <div className="source-row" key={source.id}>
          <span className="domain">
            {source.url} {source.is_custom ? <span className="field-hint">(custom)</span> : null}
          </span>
          <Button size="sm" variant="secondary" onClick={() => handleToggle(source)}>
            {source.enabled ? 'Disable' : 'Enable'}
          </Button>
          {!!source.is_custom && (
            <Button size="sm" variant="danger" onClick={() => handleDelete(source)}>
              Remove
            </Button>
          )}
        </div>
      ))}
      <form className="add-source-row" onSubmit={handleAdd}>
        <Input
          name={`source-url-${topicKey || 'general'}`}
          placeholder="Add a custom source (domain or URL)"
          value={newUrl}
          onChange={(e) => setNewUrl(e.target.value)}
        />
        <Button size="sm" type="submit" loading={adding}>
          Add
        </Button>
      </form>
    </div>
  );
}
