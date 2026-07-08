import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';

const TABS = [
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/prompts', label: 'Prompts' },
  { to: '/admin/sources', label: 'Topics & Sources' },
  { to: '/admin/compliance-rules', label: 'ICAI Ruleset' },
  { to: '/admin/deadlines', label: 'Deadline Calendar' },
];

export function AdminLayout() {
  return (
    <div>
      <div className="page-header">
        <h1>Admin</h1>
        <p>Instance-wide settings — visible to admins only.</p>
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
