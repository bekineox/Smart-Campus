'use client';

/**
 * Session Provider — Centralized auth/session context.
 *
 * Provides user, role, and session state to all children components.
 * The sidebar and topbar consume this context instead of independently
 * fetching `/api/auth/profile`.
 *
 * IMPORTANT: This provider is a PASSIVE consumer. It reads from localStorage
 * (populated by `markAuthenticated()` in each role layout's `verifySession`).
 * It does NOT call `fetchWithAuth` — doing so would trigger `clearAuth()` on 401,
 * which force-redirects to `/login` and causes logout loops on unauthenticated pages.
 *
 * Data flow:
 *   Auth Layout (verifySession) → markAuthenticated() → localStorage
 *   SessionProvider → reads localStorage + listens for storage events
 *   Sidebar/Topbar → useSession() → reads from context
 */

import React, { createContext, useContext, useMemo, useSyncExternalStore, useCallback } from 'react';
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
  /** Whether the session is currently loading (always false — reads are synchronous) */
  isLoading: boolean;
  /** Check a permission against the current user's role */
  checkPermission: (action: Permission) => boolean;
  /** Role-based base path for routing (/admin, /department, /student, /union-studio) */
  roleBasePath: string;
};

// ─── Context ─────────────────────────────────────────────────────────────────

const SessionContext = createContext<SessionContextValue>({
  user: null,
  role: null,
  isManager: false,
  isLoading: false,
  checkPermission: () => false,
  roleBasePath: '/student',
});

// ─── LocalStorage reader ─────────────────────────────────────────────────────

let cachedRaw: string | null = null;
let cachedParsed: SessionUser | null = null;

function getSessionSnapshot(): SessionUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('smartCampusUser');
    if (!raw) return null;
    
    // Only parse if the raw string changed, to avoid returning a new object reference every time
    // which causes useSyncExternalStore to trigger an infinite re-render loop (React Error #185)
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedParsed = JSON.parse(raw) as SessionUser;
    }
    
    return cachedParsed;
  } catch {
    return null;
  }
}

function getServerSnapshot(): SessionUser | null {
  return null; // SSR — no localStorage
}

function subscribeToSession(onStoreChange: () => void): () => void {
  // Listen for storage events (fired by markAuthenticated / clearAuth)
  const handler = (e: StorageEvent) => {
    if (e.key === 'token' || e.key === 'smartCampusUser' || e.key === null) {
      onStoreChange();
    }
  };
  window.addEventListener('storage', handler);
  return () => window.removeEventListener('storage', handler);
}

// ─── Provider ────────────────────────────────────────────────────────────────

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const user = useSyncExternalStore(subscribeToSession, getSessionSnapshot, getServerSnapshot);

  const value = useMemo<SessionContextValue>(() => {
    const role = user?.role ?? null;
    const isManager = user?.isManager ?? false;

    const roleBasePath =
      role === 'ADMIN'
        ? '/admin'
        : role === 'STAFF'
          ? '/department'
          : role === 'UNION_PRESIDENT'
            ? '/union-studio'
            : '/student';

    return {
      user,
      role,
      isManager,
      isLoading: false, // synchronous read from localStorage — never loading
      checkPermission: (action: Permission) => hasPermission(role, action, { isManager }),
      roleBasePath,
    };
  }, [user]);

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
