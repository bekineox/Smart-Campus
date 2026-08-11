'use client';

/**
 * Session Provider — Centralized auth/session context.
 *
 * Provides user, role, and session state to all children components.
 * The sidebar and topbar consume this context instead of independently
 * fetching `/api/auth/profile`.
 *
 * Data flow:
 *   Auth Layout (verifySession) → markAuthenticated() → localStorage
 *   SessionProvider → useQuery(['session']) → reads from localStorage + validates
 *   Sidebar/Topbar → useSession() → reads from context
 */

import React, { createContext, useContext, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import type { Permission } from '@/lib/permissions';
import { hasPermission } from '@/lib/permissions';

// ─── Types ───────────────────────────────────────────────────────────────────

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  departmentId?: string | null;
  isManager?: boolean;
};

export type SessionContextValue = {
  /** The authenticated user, or null if not yet loaded */
  user: SessionUser | null;
  /** Shorthand for user.role */
  role: string | null;
  /** Whether the user is a department manager (staff-specific) */
  isManager: boolean;
  /** Whether the session is currently loading */
  isLoading: boolean;
  /** Check a permission against the current user's role */
  checkPermission: (action: Permission) => boolean;
  /** Role-based base path for routing (/admin, /department, /student) */
  roleBasePath: string;
};

// ─── Context ─────────────────────────────────────────────────────────────────

const SessionContext = createContext<SessionContextValue>({
  user: null,
  role: null,
  isManager: false,
  isLoading: true,
  checkPermission: () => false,
  roleBasePath: '/student',
});

// ─── Provider ────────────────────────────────────────────────────────────────

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading } = useQuery<SessionUser | null>({
    queryKey: ['session'],
    queryFn: async () => {
      // First, try to get the cached user from localStorage (set by markAuthenticated)
      const cached = localStorage.getItem('smartCampusUser');
      if (cached) {
        try {
          return JSON.parse(cached) as SessionUser;
        } catch {
          // Fall through to API call
        }
      }

      // Validate session with the server
      const res = await fetchWithAuth('/api/auth/profile', {
        credentials: 'include',
      });
      if (!res.ok) return null;
      return res.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes — don't refetch on every mount
    refetchOnWindowFocus: false,
  });

  const value = useMemo<SessionContextValue>(() => {
    const role = user?.role ?? null;
    const isManager = user?.isManager ?? false;

    const roleBasePath =
      role === 'ADMIN'
        ? '/admin'
        : role === 'STAFF'
          ? '/department'
          : '/student';

    return {
      user: user ?? null,
      role,
      isManager,
      isLoading,
      checkPermission: (action: Permission) => hasPermission(role, action),
      roleBasePath,
    };
  }, [user, isLoading]);

  return (
    <SessionContext.Provider value={value}>
      {children}
    </SessionContext.Provider>
  );
}

// ─── Hook ────────────────────────────────────────────────────────────────────

/**
 * Access the current session from any component within the provider tree.
 *
 * @example
 * const { user, role, checkPermission } = useSession();
 * if (checkPermission('issues:view-all')) { ... }
 */
export function useSession(): SessionContextValue {
  return useContext(SessionContext);
}
