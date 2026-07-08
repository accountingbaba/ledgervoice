import { get, patch, post } from './client.js';

export function getContent({ status, type } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (type) params.set('type', type);
  const qs = params.toString();
  return get(`/api/content${qs ? `?${qs}` : ''}`);
}

export const setContentStatus = (id, status) => patch('/api/content', { id, status });
export const runNow = () => post('/api/content/run');
