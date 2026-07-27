'use client';

import { useSyncExternalStore } from 'react';

const subscribeToAuthToken = (onStoreChange: () => void) => {
  window.addEventListener('storage', onStoreChange);
  return () => window.removeEventListener('storage', onStoreChange);
};

const getAuthTokenSnapshot = (): string | null | undefined => localStorage.getItem('token');
const getServerAuthTokenSnapshot = (): string | null | undefined => undefined;

export function useAuthToken() {
  return useSyncExternalStore(
    subscribeToAuthToken,
    getAuthTokenSnapshot,
    getServerAuthTokenSnapshot
  );
}

export function getUserIdFromToken(token: string | null | undefined) {
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split('.')[1])) as { sub?: string };
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

export function getUserRoleFromToken(token: string | null | undefined) {
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split('.')[1])) as { role?: string };
    return payload.role ?? null;
  } catch {
    return null;
  }
}
