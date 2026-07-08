import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { PageSpinner } from '../common/Spinner.jsx';

export function PublicOnlyRoute({ children }) {
  const { status } = useAuth();

  if (status === 'loading') return <PageSpinner />;
  if (status === 'authed') return <Navigate to="/dashboard" replace />;
  return children;
}
