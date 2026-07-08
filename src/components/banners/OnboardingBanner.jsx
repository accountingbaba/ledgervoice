import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useOnboarding } from '../../context/OnboardingContext.jsx';

const STEP_LABELS = {
  1: 'finish your voice/brand profile',
  2: 'add an API key',
  3: 'choose your topics',
};

export function OnboardingBanner() {
  const { isComplete, loading, dismissed, dismiss, firstIncompleteStep } = useOnboarding();
  const navigate = useNavigate();
  const location = useLocation();

  if (loading || isComplete || dismissed || location.pathname === '/onboarding') return null;

  return (
    <div className="banner banner-info">
      <div className="banner-body">
        Finish setting up your account — {STEP_LABELS[firstIncompleteStep]} to get the most out of
        LedgerVoice.{' '}
        <a href="#" onClick={(e) => { e.preventDefault(); navigate(`/onboarding?step=${firstIncompleteStep}`); }}>
          Continue setup
        </a>
      </div>
      <button className="banner-dismiss" onClick={dismiss} aria-label="Dismiss">
        ×
      </button>
    </div>
  );
}
