export async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem('accessToken');
  
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  
  // Set JSON headers by default if payload exists
  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  // Prepend /api proxy route
  const response = await fetch(`/api${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Request failed with status ${response.status}`);
  }

  return response.json();
}

/**
 * Utility check to determine if the user has an active session token.
 */
export function hasSession(): boolean {
  return !!localStorage.getItem('accessToken');
}

/**
 * Utility helper to retrieve the stored authorization token.
 */
export function getSessionToken(): string | null {
  return localStorage.getItem('accessToken');
}
