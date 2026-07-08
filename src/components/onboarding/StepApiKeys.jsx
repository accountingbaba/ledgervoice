import React, { useEffect, useState } from 'react';
import * as keysApi from '../../api/keys.js';
import { KeyForm } from '../settings/KeyForm.jsx';
import { Button } from '../common/Button.jsx';
import { PageSpinner } from '../common/Spinner.jsx';

const ONBOARDING_PROVIDERS = keysApi.KEY_PROVIDERS.filter((p) => !p.instanceLevel);

export function StepApiKeys({ onNext, onBack }) {
  const [keys, setKeys] = useState(null);

  async function load() {
    const { keys: fetched } = await keysApi.getKeys();
    setKeys(fetched);
  }

  useEffect(() => {
    load();
  }, []);

  if (!keys) return <PageSpinner />;

  const hasLlmKey = keys.some((k) => k.provider === 'llm_claude' || k.provider === 'llm_gemini');

  return (
    <div>
      <p style={{ marginBottom: 'var(--space-4)', color: 'var(--color-neutral-600)' }}>
        Add at least one LLM key (Claude or Gemini) to generate content. Search and image keys are
        optional but unlock research and image generation.
      </p>
      {ONBOARDING_PROVIDERS.map((providerDef) => (
        <KeyForm
          key={providerDef.value}
          providerDef={providerDef}
          existingKey={keys.find((k) => k.provider === providerDef.value)}
          onSave={async (provider, value) => {
            await keysApi.setKey(provider, value);
            await load();
          }}
          onDelete={async (provider) => {
            await keysApi.deleteKey(provider);
            await load();
          }}
        />
      ))}
      <div className="onboarding-actions">
        <Button variant="secondary" onClick={onBack}>
          Back
        </Button>
        <Button onClick={onNext} disabled={!hasLlmKey}>
          Continue
        </Button>
      </div>
    </div>
  );
}
