import React, { useCallback, useEffect, useState } from 'react';
import * as adminApi from '../api/admin.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Card } from '../components/common/Card.jsx';
import { Button } from '../components/common/Button.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { PageSpinner } from '../components/common/Spinner.jsx';

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    const { users: rows } = await adminApi.getUsers();
    setUsers(rows);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleActive(u) {
    setError(null);
    setBusyId(u.id);
    try {
      await adminApi.setUserActive(u.id, !u.active);
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setBusyId(null);
    }
  }

  if (!users) return <PageSpinner />;

  return (
    <Card>
      <h3 style={{ marginBottom: 'var(--space-3)' }}>Users</h3>
      <ErrorBanner error={error} onDismiss={() => setError(null)} />
      {users.map((u) => (
        <div className="topic-block" key={u.id}>
          <div className="topic-block-header">
            <div>
              <strong>{u.email}</strong>{' '}
              <Badge tone={u.role === 'admin' ? 'warning' : 'neutral'}>{u.role}</Badge>{' '}
              <Badge tone={u.active ? 'success' : 'danger'}>{u.active ? 'active' : 'deactivated'}</Badge>
              <div className="field-hint">Joined {u.created_at}</div>
            </div>
            <Button
              size="sm"
              variant={u.active ? 'danger' : 'secondary'}
              disabled={u.id === currentUser.id}
              loading={busyId === u.id}
              onClick={() => toggleActive(u)}
            >
              {u.active ? 'Deactivate' : 'Reactivate'}
            </Button>
          </div>
        </div>
      ))}
    </Card>
  );
}
