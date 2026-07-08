import React from 'react';

export function Spinner({ size = 'md' }) {
  return <span className={`spinner spinner-${size}`} role="status" aria-label="Loading" />;
}

export function PageSpinner() {
  return (
    <div className="spinner-page">
      <Spinner size="md" />
    </div>
  );
}
