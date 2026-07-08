import React from 'react';

export function ScorePill({ value, label, max = 100 }) {
  if (value === null || value === undefined) {
    return (
      <div className="score-pill">
        <span className="score-pill-value">—</span>
        <span className="score-pill-label">{label}</span>
      </div>
    );
  }

  const ratio = value / max;
  const tier = ratio >= 0.7 ? 'good' : ratio >= 0.4 ? 'mid' : 'low';

  return (
    <div className={`score-pill score-pill-${tier}`}>
      <span className="score-pill-value">
        {value}
        {max !== 100 ? `/${max}` : ''}
      </span>
      <span className="score-pill-label">{label}</span>
    </div>
  );
}
