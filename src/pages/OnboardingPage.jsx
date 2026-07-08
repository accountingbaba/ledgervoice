import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useOnboarding } from '../context/OnboardingContext.jsx';
import { OnboardingLayout } from '../components/onboarding/OnboardingLayout.jsx';
import { StepProfile } from '../components/onboarding/StepProfile.jsx';
import { StepApiKeys } from '../components/onboarding/StepApiKeys.jsx';
import { StepTopics } from '../components/onboarding/StepTopics.jsx';
import { PageSpinner } from '../components/common/Spinner.jsx';

export function OnboardingPage() {
  const { loading, stepsStatus, firstIncompleteStep, refresh } = useOnboarding();
  const [searchParams, setSearchParams] = useSearchParams();
  const [step, setStep] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    const fromQuery = Number(searchParams.get('step'));
    setStep(fromQuery >= 1 && fromQuery <= 3 ? fromQuery : firstIncompleteStep);
    // only run once loading resolves / on first mount — step navigation afterwards is local
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  if (loading || step === null) return <PageSpinner />;

  function goTo(nextStep) {
    setStep(nextStep);
    setSearchParams({ step: String(nextStep) });
  }

  async function handleStepSaved(nextStep) {
    await refresh();
    goTo(nextStep);
  }

  async function handleFinish() {
    await refresh();
    navigate('/dashboard');
  }

  return (
    <OnboardingLayout step={step} stepsStatus={stepsStatus}>
      {step === 1 && <StepProfile onNext={() => handleStepSaved(2)} />}
      {step === 2 && <StepApiKeys onNext={() => handleStepSaved(3)} onBack={() => goTo(1)} />}
      {step === 3 && <StepTopics onFinish={handleFinish} onBack={() => goTo(2)} />}
    </OnboardingLayout>
  );
}
