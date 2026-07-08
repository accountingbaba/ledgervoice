import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

const LINKS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/history', label: 'History' },
  { to: '/performance', label: 'Performance' },
  { to: '/settings', label: 'Settings' },
];

export function NavBar() {
  const { user, logout } = useAuth();
  const links = user?.role === 'admin' ? [...LINKS, { to: '/admin', label: 'Admin' }] : LINKS;

  return (
    <nav className="app-nav">
      <NavLink to="/dashboard" className="app-nav-brand">
        LedgerVoice
      </NavLink>
      <div className="app-nav-links">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => `app-nav-link${isActive ? ' active' : ''}`}
          >
            {link.label}
          </NavLink>
        ))}
        <div className="app-nav-user">
          <span>{user?.email}</span>
          <button className="btn btn-ghost btn-sm" onClick={logout}>
            Log out
          </button>
        </div>
      </div>
    </nav>
  );
}
