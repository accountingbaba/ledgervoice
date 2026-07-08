import React from 'react';

export function ErrorBanner({ error, tone = 'danger', onDismiss, children }) {
  if (!error && !children) return null;
  const message = children || error?.message || 'Something went wrong.';

  return (
    <div className={`banner banner-${tone}`}>
      <div className="banner-body">{message}</div>
      {onDismiss && (
        <button className="banner-dismiss" onClick={onDismiss} aria-label="Dismiss">
          ×
        </button>
      )}
    </div>
  );
}
