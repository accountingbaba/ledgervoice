import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import * as authApi from '../api/auth.js';
import { Input } from '../components/common/Input.jsx';
import { Button } from '../components/common/Button.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { message: msg } = await authApi.requestReset(email);
      setMessage(msg);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <h2 style={{ marginBottom: 'var(--space-4)' }}>Reset your password</h2>
      <ErrorBanner error={error} />
      {message ? (
        <p>{message}</p>
      ) : (
        <form onSubmit={handleSubmit}>
          <Input
            label="Email"
            type="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
          />
          <Button type="submit" block loading={loading}>
            Send reset link
          </Button>
        </form>
      )}
      <div className="auth-card-footer">
        <Link to="/login">Back to log in</Link>
      </div>
    </div>
  );
}
