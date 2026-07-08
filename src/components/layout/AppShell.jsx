import React from 'react';
import { Outlet } from 'react-router-dom';
import { NavBar } from './NavBar.jsx';
import { OnboardingBanner } from '../banners/OnboardingBanner.jsx';
import { MissingLlmKeyBanner } from '../banners/MissingLlmKeyBanner.jsx';

export function AppShell() {
  return (
    <div className="app-shell">
      <NavBar />
      <main className="app-main">
        <MissingLlmKeyBanner />
        <OnboardingBanner />
        <Outlet />
      </main>
    </div>
  );
}
