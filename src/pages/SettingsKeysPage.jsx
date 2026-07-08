import React from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useApiKeyStatus } from '../hooks/useApiKeyStatus.js';
import { KEY_PROVIDERS, setKey, deleteKey } from '../api/keys.js';
import { KeyForm } from '../components/settings/KeyForm.jsx';
import { ImageCapabilityBanner } from '../components/settings/ImageCapabilityBanner.jsx';
import { Card } from '../components/common/Card.jsx';
import { PageSpinner } from '../components/common/Spinner.jsx';

export function SettingsKeysPage() {
  const { user } = useAuth();
  const { keys, imageCapability, loading, refresh } = useApiKeyStatus();

  if (loading) return <PageSpinner />;

  return (
    <Card>
      <h3 style={{ marginBottom: 'var(--space-3)' }}>API keys</h3>
      <ImageCapabilityBanner imageCapability={imageCapability} />
      {KEY_PROVIDERS.map((providerDef) => (
        <KeyForm
          key={providerDef.value}
          providerDef={providerDef}
          existingKey={keys.find((k) => k.provider === providerDef.value)}
          disabled={providerDef.instanceLevel && user.role !== 'admin'}
          onSave={async (provider, value) => {
            await setKey(provider, value);
            await refresh();
          }}
          onDelete={async (provider) => {
            await deleteKey(provider);
            await refresh();
          }}
        />
      ))}
    </Card>
  );
}
