import React from 'react';
import { ErrorBanner } from '../common/ErrorBanner.jsx';

export function ImageCapabilityBanner({ imageCapability }) {
  if (!imageCapability || imageCapability.ok) return null;
  return <ErrorBanner tone="warning">{imageCapability.reason}</ErrorBanner>;
}
