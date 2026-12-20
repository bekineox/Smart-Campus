import { SESSION_CLEARED_STORAGE_KEY } from './session-storage';

const API_BASE_URL = '';
const COOKIE_AUTH_TOKEN_MARKER = '__smart_campus_cookie_auth__';

/**
 * Centralized API client for Smart Campus frontend.
 * Uses HttpOnly auth cookies, refreshes on 401, and handles logout.
 */

let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

export type ClientSessionUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  departmentId?: string | null;
  isManager?: boolean;
};

export function markAuthenticated(user?: ClientSessionUser): void {
  try {
    localStorage.setItem('token', COOKIE_AUTH_TOKEN_MARKER);
    localStorage.removeItem('refreshToken');
    localStorage.removeItem(SESSION_CLEARED_STORAGE_KEY);
    if (user) {
      localStorage.setItem('smartCampusUser', JSON.stringify(user));
    }
    window.dispatchEvent(new StorageEvent('storage', { key: 'token' }));
  } catch {
    // Ignore storage quota/privacy restrictions; HttpOnly cookies carry the session.
  }
}

/**
 * Attempt to refresh the cookie-backed access token using the HttpOnly refresh cookie.
 */
async function doRefresh(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });

    if (!res.ok) {
      return false;
    }

    const data = await res.json().catch(() => ({}));
    if (data.user) {
      markAuthenticated(data.user);
    } else {
      markAuthenticated();
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Coordinated refresh to prevent multiple simultaneous refresh attempts.
 */
function coordinatedRefresh(): Promise<boolean> {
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
 * Fetch wrapper that uses same-origin HttpOnly cookies and refreshes on 401.
 */
export async function fetchWithAuth(
  input: string | URL | globalThis.Request,
  init?: RequestInit,
): Promise<Response> {
  const headers = new Headers(init?.headers);
  if (!headers.has('Content-Type') && init?.body && typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(input, {
    ...init,
    credentials: init?.credentials ?? 'include',
    headers,
  });

  if (response.status === 401) {
    const refreshed = await coordinatedRefresh();
    if (refreshed) {
      return fetch(input, {
        ...init,
        credentials: init?.credentials ?? 'include',
        headers,
      });
    }
    clearAuth();
  }

  return response;
}

/**
 * Call the backend logout endpoint to revoke the current refresh token,
 * then clear all auth state from the client.
 */
export async function logout(options?: { redirectToLogin?: boolean }): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/api/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    });
  } catch {
    // Best-effort: even if the network request fails, we still clear local state
  }
  if (options?.redirectToLogin === false) {
    clearLocalSessionState();
    return;
  }
  clearAuth();
}

/**
 * Clear local auth storage markers without forcing a navigation redirect.
 */
export function clearLocalSessionState(): void {
  try {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('smartCampusUser');
    localStorage.setItem(SESSION_CLEARED_STORAGE_KEY, '1');
    window.dispatchEvent(new StorageEvent('storage', { key: 'token' }));
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
}

/**
 * Clear all local auth state without calling the backend.
 * Use this when the server has already invalidated tokens (e.g., logout-all-devices).
 */
export function clearAuth(): void {
  clearLocalSessionState();
  if (
    typeof window !== 'undefined' &&
    window.location.pathname !== '/login' &&
    window.location.pathname !== '/register'
  ) {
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
  return fetch(input, { ...init, credentials: init?.credentials ?? 'include', headers });
}

export type LoginHistoryEntry = {
  id: string;
  ipAddress: string;
  userAgent: string | null;
  timestamp: string | Date;
};

export type SecurityInfoResponse = {
  accountCreated?: string | Date;
  lastPasswordChange?: string | Date;
  activeSessions: number;
  loginHistory: LoginHistoryEntry[];
};
