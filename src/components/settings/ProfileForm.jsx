import React, { useEffect, useState } from 'react';
import * as profileApi from '../../api/profile.js';
import { Input } from '../common/Input.jsx';
import { Select } from '../common/Select.jsx';
import { TextArea } from '../common/TextArea.jsx';
import { Checkbox } from '../common/Checkbox.jsx';
import { Button } from '../common/Button.jsx';
import { ErrorBanner } from '../common/ErrorBanner.jsx';
import { PageSpinner } from '../common/Spinner.jsx';

function toCsv(arr) {
  return (arr || []).join(', ');
}
function fromCsv(str) {
  return str
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function ProfileForm() {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    profileApi.getProfile().then(({ profile }) => {
      setForm({
        name: profile.name || '',
        designation: profile.designation || '',
        firm_name: profile.firm_name || '',
        specializations: toCsv(profile.specializations),
        tone: profile.tone || 'conversational',
        audience: profile.audience || 'sme_clients',
        banned_words: toCsv(profile.banned_words),
        signature_line: profile.signature_line || '',
        membership_no: profile.membership_no || '',
        other_ventures: toCsv(profile.other_ventures),
        cop_self_certified: !!profile.cop_self_certified,
        logo_choice: profile.logo_choice || 'none',
      });
    });
  }, []);

  if (!form) return <PageSpinner />;

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    setSaved(false);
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
        specializations: fromCsv(form.specializations),
        tone: form.tone,
        audience: form.audience,
        banned_words: fromCsv(form.banned_words),
        signature_line: form.signature_line,
        membership_no: form.membership_no,
        other_ventures: fromCsv(form.other_ventures),
        cop_self_certified: form.cop_self_certified,
        logo_choice: form.logo_choice,
      });
      setSaved(true);
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <ErrorBanner error={error} />
      {saved && <p className="field-hint" style={{ marginBottom: 'var(--space-3)' }}>Saved.</p>}

      <Input name="name" label="Your name" value={form.name} onChange={(e) => update('name', e.target.value)} />
      <Input
        name="designation"
        label="Designation"
        placeholder="Chartered Accountant"
        value={form.designation}
        onChange={(e) => update('designation', e.target.value)}
      />
      <Input name="firm_name" label="Firm name" value={form.firm_name} onChange={(e) => update('firm_name', e.target.value)} />
      <Input
        name="specializations"
        label="Specializations"
        hint="Comma-separated"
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
      <Input
        name="signature_line"
        label="Signature / sign-off line"
        value={form.signature_line}
        onChange={(e) => update('signature_line', e.target.value)}
      />
      <Input
        name="membership_no"
        label="Membership number / FRN"
        hint="Optional — you'll be able to toggle whether it's included per channel at export time"
        value={form.membership_no}
        onChange={(e) => update('membership_no', e.target.value)}
      />
      <TextArea
        name="banned_words"
        label="Banned words"
        hint="Comma-separated — words the generator should never use"
        value={form.banned_words}
        onChange={(e) => update('banned_words', e.target.value)}
        rows={2}
      />
      <TextArea
        name="other_ventures"
        label="Other non-CA business ventures"
        hint="Comma-separated — used to flag posts that cross-promote a side business using your CA identity"
        value={form.other_ventures}
        onChange={(e) => update('other_ventures', e.target.value)}
        rows={2}
      />

      <div className="field">
        <Checkbox
          name="cop_self_certified"
          label="I hold a valid Certificate of Practice issued by ICAI"
          checked={form.cop_self_certified}
          onChange={(e) => {
            const checked = e.target.checked;
            update('cop_self_certified', checked);
            if (!checked && form.logo_choice === 'icai_official') {
              update('logo_choice', 'none');
            }
          }}
        />
        <span className="field-hint">Self-certification only — not verified against ICAI's register.</span>
      </div>

      <Select name="logo_choice" label="Logo to use in generated images" value={form.logo_choice} onChange={(e) => update('logo_choice', e.target.value)}>
        <option value="none">None</option>
        <option value="own">My uploaded logo</option>
        <option value="icai_official" disabled={!form.cop_self_certified}>
          Official ICAI &quot;CA India&quot; logo{!form.cop_self_certified ? ' (requires COP self-certification above)' : ''}
        </option>
      </Select>

      <Button type="submit" loading={saving}>
        Save profile
      </Button>
    </form>
  );
}
