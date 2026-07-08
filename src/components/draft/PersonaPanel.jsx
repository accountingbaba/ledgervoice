import React from 'react';
import { PersonaCard } from './PersonaCard.jsx';

const RECOMMENDATION_LABELS = {
  post_as_is: 'Post as-is',
  post_with_one_change: 'Post with one change',
  rewrite_required: 'Rewrite required',
  unavailable: 'Persona review unavailable',
};

export function PersonaPanel({ personaPanel }) {
  if (!personaPanel) return null;
  const { personas = [], recommendation, error } = personaPanel;

  return (
    <div>
      {personas.length > 0 && (
        <div className="persona-grid">
          {personas.map((persona, i) => (
            <PersonaCard key={i} persona={persona} />
          ))}
        </div>
      )}
      {recommendation && (
        <div className={`banner banner-${recommendation === 'post_as_is' ? 'info' : recommendation === 'rewrite_required' ? 'danger' : 'warning'}`}>
          <div className="banner-body">
            <strong>{RECOMMENDATION_LABELS[recommendation] || recommendation}</strong>
            {error && recommendation === 'unavailable' ? ` — ${error}` : ''}
          </div>
        </div>
      )}
    </div>
  );
}
