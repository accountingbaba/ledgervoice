import React from 'react';
import { Link } from 'react-router-dom';
import { useApiKeyStatus } from '../../hooks/useApiKeyStatus.js';

const CHECKS = [
  { label: 'LLM key (Claude or Gemini)', test: (has) => has('llm_claude') || has('llm_gemini') },
  { label: 'Search key (Tavily)', test: (has) => has('search_tavily') },
  { label: 'Image key', test: (has) => has('image_gemini') },
];

export function KeyStatusChecklist() {
  const { hasProvider, loading } = useApiKeyStatus();

  if (loading) return null;

  return (
    <div className="card">
      <h3 style={{ marginBottom: 'var(--space-3)' }}>API key status</h3>
      <div className="checklist">
        {CHECKS.map((check) => {
          const ok = check.test(hasProvider);
          return (
            <div className="checklist-row" key={check.label}>
              <span className={`status-dot ${ok ? 'ok' : 'missing'}`} />
              <span>{check.label}</span>
              {!ok && <Link to="/settings/keys">Add key</Link>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
