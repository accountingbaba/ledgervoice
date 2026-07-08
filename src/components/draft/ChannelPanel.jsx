import React from 'react';
import { CopyButton } from '../common/CopyButton.jsx';
import { ErrorBanner } from '../common/ErrorBanner.jsx';

export function ChannelPanel({ title, body, subject, advisory }) {
  if (!body) {
    return (
      <p className="channel-panel-empty">Run Repurpose to generate the {title} version.</p>
    );
  }

  const copyText = subject ? `${subject}\n\n${body}` : body;

  return (
    <div>
      {advisory && <ErrorBanner tone="warning">{advisory}</ErrorBanner>}
      <div className="post-view-header">
        <h3>{title}</h3>
        <CopyButton text={copyText} />
      </div>
      {subject && (
        <p>
          <strong>Subject:</strong> {subject}
        </p>
      )}
      <p className="channel-panel-body">{body}</p>
    </div>
  );
}
