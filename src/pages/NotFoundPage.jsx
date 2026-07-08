import React from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState.jsx';

export function NotFoundPage() {
  return (
    <EmptyState
      title="Page not found"
      body="The page you're looking for doesn't exist."
      action={<Link to="/dashboard">Go to dashboard</Link>}
    />
  );
}
