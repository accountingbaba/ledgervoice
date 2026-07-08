import React, { useState } from 'react';
import { Button } from './Button.jsx';

export function CopyButton({ text, label = 'Copy' }) {
  const [copied, setCopied] = useState(false);

  const handleClick = async () => {
    try {
      await navigator.clipboard.writeText(text || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard API unavailable/denied — silently no-op, nothing else we can do
    }
  };

  return (
    <Button variant="secondary" size="sm" className="copy-btn" onClick={handleClick} disabled={!text}>
      {copied ? 'Copied' : label}
    </Button>
  );
}
