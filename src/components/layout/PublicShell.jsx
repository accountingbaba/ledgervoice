import React from 'react';
import { Outlet } from 'react-router-dom';

export function PublicShell() {
  return (
    <div className="public-shell">
      <div className="auth-card">
        <div className="brand">
          <span className="brand-name">LedgerVoice</span>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
