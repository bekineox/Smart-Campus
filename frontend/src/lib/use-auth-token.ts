'use client';

import { useSyncExternalStore } from 'react';
import { SESSION_CLEARED_STORAGE_KEY } from './session-storage';

const COOKIE_AUTH_TOKEN_MARKER = '__smart_campus_cookie_auth__';

const subscribeToAuthToken = (onStoreChange: () => void) => {
  window.addEventListener('storage', onStoreChange);
  return () => window.removeEventListener('storage', onStoreChange);
};

function hasAuthCookieMarker(): boolean {
  if (typeof document === 'undefined') return false;
  return document.cookie.split(';').some((cookie) => cookie.trim().startsWith('sc_auth_present='));
}

const getAuthTokenSnapshot = (): string | null | undefined => {
  try {
    if (localStorage.getItem(SESSION_CLEARED_STORAGE_KEY) === '1') {
      return null;
    }
    return (
      localStorage.getItem('token') ||
      (localStorage.getItem('smartCampusUser') ? COOKIE_AUTH_TOKEN_MARKER : null) ||
      (hasAuthCookieMarker() ? COOKIE_AUTH_TOKEN_MARKER : null)
    );
  } catch {
    return hasAuthCookieMarker() ? COOKIE_AUTH_TOKEN_MARKER : null;
  }
};
const getServerAuthTokenSnapshot = (): string | null | undefined => undefined;

export function useAuthToken() {
  return useSyncExternalStore(
    subscribeToAuthToken,
    getAuthTokenSnapshot,
    getServerAuthTokenSnapshot
  );
}

function getStoredUser(): { id?: string; role?: string } | null {
  try {
    const raw = localStorage.getItem('smartCampusUser');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getUserIdFromToken(token: string | null | undefined) {
  if (!token) return null;

  if (token === COOKIE_AUTH_TOKEN_MARKER) {
    return getStoredUser()?.id ?? null;
  }

  try {
    const payload = JSON.parse(atob(token.split('.')[1])) as { sub?: string };
    return payload.sub ?? null;
  } catch {
    return getStoredUser()?.id ?? null;
  }
}

export function getUserRoleFromToken(token: string | null | undefined) {
  if (!token) return null;

  if (token === COOKIE_AUTH_TOKEN_MARKER) {
    return getStoredUser()?.role ?? null;
  }

  try {
    const payload = JSON.parse(atob(token.split('.')[1])) as { role?: string };
    return payload.role ?? null;
  } catch {
    return getStoredUser()?.role ?? null;
  }
}
