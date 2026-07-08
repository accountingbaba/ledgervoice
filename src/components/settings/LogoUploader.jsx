import React, { useEffect, useRef, useState } from 'react';
import * as profileApi from '../../api/profile.js';
import { Button } from '../common/Button.jsx';
import { ErrorBanner } from '../common/ErrorBanner.jsx';

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
const MAX_BYTES = 2 * 1024 * 1024;

export function LogoUploader() {
  const [hasLogo, setHasLogo] = useState(false);
  const [checking, setChecking] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null);
  const [cacheBust, setCacheBust] = useState(0);
  const fileInputRef = useRef(null);

  async function refresh() {
    setChecking(true);
    const exists = await profileApi.logoExists();
    setHasLogo(exists);
    setChecking(false);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError({ message: 'Logo must be PNG, JPEG, WebP, or SVG' });
      return;
    }
    if (file.size > MAX_BYTES) {
      setError({ message: 'Logo must be under 2MB' });
      return;
    }

    setUploading(true);
    try {
      await profileApi.uploadLogo(file);
      setCacheBust((n) => n + 1);
      await refresh();
    } catch (err) {
      setError(err);
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete() {
    setError(null);
    setDeleting(true);
    try {
      await profileApi.deleteLogo();
      await refresh();
    } catch (err) {
      setError(err);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <ErrorBanner error={error} onDismiss={() => setError(null)} />
      <div className="logo-uploader">
        {!checking && hasLogo && (
          <img className="logo-preview" src={`/api/profile/logo?v=${cacheBust}`} alt="Your logo" />
        )}
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            loading={uploading}
          >
            {hasLogo ? 'Replace logo' : 'Upload logo'}
          </Button>
          {hasLogo && (
            <Button variant="danger" size="sm" onClick={handleDelete} loading={deleting} style={{ marginLeft: 'var(--space-2)' }}>
              Remove
            </Button>
          )}
          <p className="field-hint" style={{ marginTop: 'var(--space-2)' }}>
            PNG, JPEG, WebP, or SVG. Max 2MB.
          </p>
        </div>
      </div>
    </div>
  );
}
