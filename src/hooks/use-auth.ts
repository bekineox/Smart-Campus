'use client';

import { useCallback, useEffect, useState } from 'react';
import type { ClientSessionUser } from '@/lib/api';

export type UseAuthResult = {
  user: ClientSessionUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
  /** Re-fetch the profile from the server. */
  refresh: () => Promise<void>;
};

/**
 * Resolve the current session user from `/api/auth/profile`.
 * Works with the HttpOnly cookie session (credentials: 'include').
 */
export function useAuth(): UseAuthResult {
  const [user, setUser] = useState<ClientSessionUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/profile', { credentials: 'include' });
      if (!response.ok) {
        setUser(null);
        return;
      }
      const data = await response.json();
      setUser(data.user ?? data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load session');
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { user, isLoading, isAuthenticated: user !== null, error, refresh };
}
