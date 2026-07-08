import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useOnboarding } from '../../context/OnboardingContext.jsx';

// Persistent (not dismissible) — a missing LLM key actually blocks generation, so unlike the
// softer OnboardingBanner this one stays until it's resolved.
export function MissingLlmKeyBanner() {
  const { stepsStatus, loading } = useOnboarding();
  const location = useLocation();

  if (loading || stepsStatus.keys || location.pathname === '/settings/keys') return null;

  return (
    <div className="banner banner-warning">
      <div className="banner-body">
        No LLM key configured yet — LedgerVoice can't generate drafts until you add one.{' '}
        <Link to="/settings/keys">Add an API key</Link>
      </div>
    </div>
  );
}
