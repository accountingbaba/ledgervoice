import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { PageSpinner } from '../common/Spinner.jsx';

export function ProtectedRoute({ children }) {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <PageSpinner />;
  if (status === 'anon') return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}
