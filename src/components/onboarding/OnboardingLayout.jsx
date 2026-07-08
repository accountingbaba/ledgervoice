import React from 'react';
import { useNavigate } from 'react-router-dom';

const STEPS = [
  { n: 1, label: 'Profile' },
  { n: 2, label: 'API Keys' },
  { n: 3, label: 'Topics' },
];

export function OnboardingLayout({ step, stepsStatus, children }) {
  const navigate = useNavigate();
  const doneFor = { 1: stepsStatus.profile, 2: stepsStatus.keys, 3: stepsStatus.topics };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Set up LedgerVoice</h1>
          <p>Three quick steps — you can skip and come back any time.</p>
        </div>
        <button className="btn btn-ghost" onClick={() => navigate('/dashboard')}>
          Skip for now
        </button>
      </div>
      <div className="onboarding-steps">
        {STEPS.map((s) => (
          <div
            key={s.n}
            className={`onboarding-step${s.n === step ? ' active' : doneFor[s.n] ? ' done' : ''}`}
          >
            {doneFor[s.n] ? '✓ ' : `${s.n}. `}
            {s.label}
          </div>
        ))}
      </div>
      <div className="card">{children}</div>
    </div>
  );
}
