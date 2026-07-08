import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { getProfile } from '../api/profile.js';
import { getKeys } from '../api/keys.js';
import { getTopics } from '../api/topics.js';

const OnboardingContext = createContext(null);

const EMPTY_STATUS = { profile: false, keys: false, topics: false };

export function OnboardingProvider({ children }) {
  const { status: authStatus } = useAuth();
  const [stepsStatus, setStepsStatus] = useState(EMPTY_STATUS);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [{ profile }, { keys }, { user_sources }] = await Promise.all([
        getProfile(),
        getKeys(),
        getTopics(),
      ]);
      setStepsStatus({
        profile: !!profile.name,
        keys: keys.some((k) => k.provider === 'llm_claude' || k.provider === 'llm_gemini'),
        topics: new Set(user_sources.map((s) => s.topic_key).filter(Boolean)).size > 0,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authStatus === 'authed') {
      refresh();
    } else if (authStatus === 'anon') {
      setStepsStatus(EMPTY_STATUS);
      setLoading(false);
    }
  }, [authStatus, refresh]);

  const isComplete = stepsStatus.profile && stepsStatus.keys && stepsStatus.topics;
  const firstIncompleteStep = !stepsStatus.profile ? 1 : !stepsStatus.keys ? 2 : !stepsStatus.topics ? 3 : 1;

  return (
    <OnboardingContext.Provider
      value={{
        stepsStatus,
        isComplete,
        loading,
        firstIncompleteStep,
        dismissed,
        dismiss: () => setDismissed(true),
        refresh,
      }}
    >
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const ctx = useContext(OnboardingContext);
  if (!ctx) throw new Error('useOnboarding must be used within an OnboardingProvider');
  return ctx;
}
