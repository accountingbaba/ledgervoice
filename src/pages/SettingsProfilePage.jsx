import React from 'react';
import { Card } from '../components/common/Card.jsx';
import { ProfileForm } from '../components/settings/ProfileForm.jsx';
import { LogoUploader } from '../components/settings/LogoUploader.jsx';

export function SettingsProfilePage() {
  return (
    <div>
      <Card>
        <h3 style={{ marginBottom: 'var(--space-4)' }}>Voice &amp; brand profile</h3>
        <ProfileForm />
      </Card>
      <Card>
        <h3 style={{ marginBottom: 'var(--space-4)' }}>Logo</h3>
        <LogoUploader />
      </Card>
    </div>
  );
}
