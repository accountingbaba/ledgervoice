import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as authApi from '../api/auth.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // 'loading' | 'authed' | 'anon'

  const refreshSession = useCallback(async () => {
    const { user: sessionUser } = await authApi.getSession();
    setUser(sessionUser);
    setStatus(sessionUser ? 'authed' : 'anon');
    return sessionUser;
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const setAuthedUser = useCallback((sessionUser) => {
    setUser(sessionUser);
    setStatus('authed');
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
    setStatus('anon');
  }, []);

  return (
    <AuthContext.Provider value={{ user, status, refreshSession, setAuthedUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
