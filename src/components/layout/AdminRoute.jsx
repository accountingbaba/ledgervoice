import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { PageSpinner } from '../common/Spinner.jsx';

// Nested inside ProtectedRoute (App.jsx) — auth status is already resolved by the time this
// mounts, so this only needs to check the role, not re-check auth/loading state.
export function AdminRoute({ children }) {
  const { user } = useAuth();
  if (!user) return <PageSpinner />;
  if (user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return children;
}
