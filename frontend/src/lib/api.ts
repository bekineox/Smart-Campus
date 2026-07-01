const API_BASE_URL = 'http://localhost:3001';

/**
 * Centralized API client for Smart Campus frontend.
 * Automatically attaches Bearer tokens, refreshes on 401, and handles logout.
 */

let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

/**
 * Attempt to refresh the access token using the stored refresh token.
 * Returns the new access token, or null if refresh failed.
 */
async function doRefresh(): Promise<string | null> {
  const refreshToken = localStorage.getItem('refreshToken');
  if (!refreshToken) return null;

  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) {
      // Refresh failed — token may be expired, revoked, or reused
      return null;
    }

    const data = await res.json();
    if (data.accessToken && data.refreshToken) {
      localStorage.setItem('token', data.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken);
      // Dispatch storage event so useAuthToken hook picks up the change
      window.dispatchEvent(new StorageEvent('storage', { key: 'token' }));
      return data.accessToken;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Coordinated refresh to prevent multiple simultaneous refresh attempts.
 */
function coordinatedRefresh(): Promise<string | null> {
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }
  isRefreshing = true;
  refreshPromise = doRefresh().finally(() => {
    isRefreshing = false;
    refreshPromise = null;
  });
  return refreshPromise;
}

/**
 * Fetch wrapper that automatically attaches the access token and refreshes on 401.
 */
export async function fetchWithAuth(
  input: string | URL | globalThis.Request,
  init?: RequestInit,
): Promise<Response> {
  const token = localStorage.getItem('token');

  const headers = new Headers(init?.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!headers.has('Content-Type') && init?.body && typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(input, {
    ...init,
    headers,
  });

  // If we got 401, try to refresh and retry once
  if (response.status === 401 && token) {
    const newToken = await coordinatedRefresh();
    if (newToken) {
      const retryHeaders = new Headers(init?.headers);
      retryHeaders.set('Authorization', `Bearer ${newToken}`);
      return fetch(input, {
        ...init,
        headers: retryHeaders,
      });
    }
    // Refresh failed — clear auth and let caller handle it
    clearAuth();
  }

  return response;
}

/**
 * Call the backend logout endpoint to revoke the current refresh token,
 * then clear all auth state from the client.
 */
export async function logout(): Promise<void> {
  const refreshToken = localStorage.getItem('refreshToken');
  if (refreshToken) {
    try {
      await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // Best-effort: even if the network request fails, we still clear local state
    }
  }
  clearAuth();
}

/**
 * Clear all local auth state without calling the backend.
 * Use this when the server has already invalidated tokens (e.g., logout-all-devices).
 */
export function clearAuth(): void {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  window.dispatchEvent(new StorageEvent('storage', { key: 'token' }));
  if (typeof window !== 'undefined') {
    window.location.href = '/login';
  }
}

/**
 * Simple wrapper for public API calls (no auth required).
 */
export async function fetchPublic(
  input: string | URL | globalThis.Request,
  init?: RequestInit,
): Promise<Response> {
  const headers = new Headers(init?.headers);
  if (!headers.has('Content-Type') && init?.body && typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}
