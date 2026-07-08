import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';

const TABS = [
  { to: '/settings/profile', label: 'Profile' },
  { to: '/settings/keys', label: 'API Keys' },
  { to: '/settings/topics', label: 'Topics & Sources' },
  { to: '/settings/prompts', label: 'Prompts' },
];

export function SettingsLayout() {
  return (
    <div>
      <div className="page-header">
        <h1>Settings</h1>
      </div>
      <div className="settings-layout">
        <nav className="settings-nav">
          {TABS.map((tab) => (
            <NavLink key={tab.to} to={tab.to} className={({ isActive }) => (isActive ? 'active' : '')}>
              {tab.label}
            </NavLink>
          ))}
        </nav>
        <div className="settings-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
