import { get, patch, postForm, del } from './client.js';

export const getProfile = () => get('/api/profile');
export const updateProfile = (fields) => patch('/api/profile', fields);

export function uploadLogo(file) {
  const formData = new FormData();
  formData.append('logo', file);
  return postForm('/api/profile/logo', formData);
}

export const deleteLogo = () => del('/api/profile/logo');

// GET /api/profile/logo returns raw bytes — used directly as an <img src> in the UI, this is
// only for probing whether a logo exists (404 = none) without rendering a broken image.
export async function logoExists() {
  const response = await fetch('/api/profile/logo', { credentials: 'include' });
  return response.ok;
}
