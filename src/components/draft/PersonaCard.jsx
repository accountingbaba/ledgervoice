import React from 'react';
import { ScorePill } from '../common/ScorePill.jsx';

export function PersonaCard({ persona }) {
  return (
    <div className="persona-card">
      <span className="name">{persona.name}</span>
      <span className="verdict">{persona.verdict}</span>
      <ScorePill value={persona.score} label="/ 10" max={10} />
    </div>
  );
}
