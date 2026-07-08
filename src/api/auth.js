import { get, post } from './client.js';

export const signup = (email, password) => post('/api/auth/signup', { email, password });
export const login = (email, password) => post('/api/auth/login', { email, password });
export const logout = () => post('/api/auth/logout');
export const requestReset = (email) => post('/api/auth/request-reset', { email });
export const resetPassword = (token, newPassword) =>
  post('/api/auth/reset-password', { token, new_password: newPassword });
export const getSession = () => get('/api/auth/session');
