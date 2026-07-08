import { get, post, del } from './client.js';

export function getDrafts({ status, contentType } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (contentType) params.set('content_type', contentType);
  const qs = params.toString();
  return get(`/api/drafts${qs ? `?${qs}` : ''}`);
}

export const createDraft = (contentItemId) => post('/api/drafts', { content_item_id: contentItemId });
export const getDraft = (id) => get(`/api/drafts/${id}`);
export const deleteDraft = (id) => del(`/api/drafts/${id}`);
export const editDraft = (id, instruction) => post(`/api/drafts/${id}/edit`, { instruction });
export const repurposeDraft = (id) => post(`/api/drafts/${id}/repurpose`);
export const approveDraft = (id) => post(`/api/drafts/${id}/approve`);
export const generateImage = (id) => post(`/api/drafts/${id}/image`);
export const getPerformanceLog = (id) => get(`/api/drafts/${id}/performance`);
export const logPerformance = (id, entry) => post(`/api/drafts/${id}/performance`, entry);

// GET /api/drafts/:id/image returns raw JPEG bytes — used directly as an <img src>; this probe
// is only for deciding whether to render the image or an empty state before one exists.
export async function imageExists(id) {
  const response = await fetch(`/api/drafts/${id}/image`, { credentials: 'include' });
  return response.ok;
}
