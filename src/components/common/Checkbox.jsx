import React from 'react';

export function Checkbox({ label, id, ...rest }) {
  const inputId = id || rest.name;
  return (
    <div className="checkbox-row">
      <input type="checkbox" id={inputId} {...rest} />
      <label htmlFor={inputId} className="field-hint" style={{ color: 'var(--color-neutral-800)' }}>
        {label}
      </label>
    </div>
  );
}
