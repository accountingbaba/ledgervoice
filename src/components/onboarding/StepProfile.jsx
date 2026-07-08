import React, { useEffect, useState } from 'react';
import * as profileApi from '../../api/profile.js';
import { Input } from '../common/Input.jsx';
import { Select } from '../common/Select.jsx';
import { Button } from '../common/Button.jsx';
import { ErrorBanner } from '../common/ErrorBanner.jsx';
import { PageSpinner } from '../common/Spinner.jsx';

export function StepProfile({ onNext }) {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    profileApi.getProfile().then(({ profile }) => {
      setForm({
        name: profile.name || '',
        designation: profile.designation || '',
        firm_name: profile.firm_name || '',
        specializations: (profile.specializations || []).join(', '),
        tone: profile.tone || 'conversational',
        audience: profile.audience || 'sme_clients',
      });
    });
  }, []);

  if (!form) return <PageSpinner />;

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await profileApi.updateProfile({
        name: form.name,
        designation: form.designation,
        firm_name: form.firm_name,
        specializations: form.specializations
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        tone: form.tone,
        audience: form.audience,
      });
      onNext();
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <ErrorBanner error={error} />
      <Input name="name" label="Your name" value={form.name} onChange={(e) => update('name', e.target.value)} required />
      <Input
        name="designation"
        label="Designation"
        placeholder="Chartered Accountant"
        value={form.designation}
        onChange={(e) => update('designation', e.target.value)}
      />
      <Input
        name="firm_name"
        label="Firm name"
        value={form.firm_name}
        onChange={(e) => update('firm_name', e.target.value)}
      />
      <Input
        name="specializations"
        label="Specializations"
        hint="Comma-separated, e.g. Direct Tax, GST, Audit"
        value={form.specializations}
        onChange={(e) => update('specializations', e.target.value)}
      />
      <Select name="tone" label="Tone" value={form.tone} onChange={(e) => update('tone', e.target.value)}>
        <option value="conversational">Conversational</option>
        <option value="professional">Professional / formal</option>
      </Select>
      <Select name="audience" label="Audience" value={form.audience} onChange={(e) => update('audience', e.target.value)}>
        <option value="individual_taxpayers">Individual taxpayers</option>
        <option value="sme_clients">SME clients</option>
        <option value="fellow_professionals">Fellow professionals</option>
        <option value="general_public">General public</option>
      </Select>
      <div className="onboarding-actions">
        <span />
        <Button type="submit" loading={saving}>
          Save &amp; continue
        </Button>
      </div>
    </form>
  );
}
