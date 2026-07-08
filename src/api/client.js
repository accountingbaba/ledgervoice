const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export class ApiError extends Error {
  constructor(status, message, body) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

// Core fetch wrapper — every /api/* call goes through this. Handles the CSRF header the
// backend's functions/_middleware.js requires on mutating methods, cookie credentials for the
// httpOnly session, and normalizes both success and error responses to plain objects.
export async function apiFetch(path, { method = 'GET', body, headers, isFormData } = {}) {
  const finalHeaders = { ...headers };
  if (MUTATING_METHODS.has(method)) {
    finalHeaders['x-lv-request'] = '1';
  }
  if (body !== undefined && !isFormData) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  const response = await fetch(path, {
    method,
    credentials: 'include',
    headers: finalHeaders,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  const contentType = response.headers.get('Content-Type') || '';
  let parsed = null;
  if (contentType.includes('application/json')) {
    parsed = await response.json().catch(() => null);
  }

  if (!response.ok) {
    const message = parsed?.error || `Request failed with status ${response.status}`;
    throw new ApiError(response.status, message, parsed);
  }

  return parsed;
}

export function get(path) {
  return apiFetch(path, { method: 'GET' });
}

export function post(path, body) {
  return apiFetch(path, { method: 'POST', body: body ?? {} });
}

export function patch(path, body) {
  return apiFetch(path, { method: 'PATCH', body });
}

export function del(path, body) {
  return apiFetch(path, { method: 'DELETE', body });
}

export function postForm(path, formData) {
  return apiFetch(path, { method: 'POST', body: formData, isFormData: true });
}
