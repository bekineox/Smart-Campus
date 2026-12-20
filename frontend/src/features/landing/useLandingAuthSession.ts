'use client';

import { useEffect } from 'react';
import { useSession, type SessionUser } from '@/components/providers/session-provider';
import { clearLocalSessionState, markAuthenticated, type ClientSessionUser } from '@/lib/api';
import { PORTAL_HOME_BY_ROLE } from '@/lib/navigation.config';
import type { Role } from '@/lib/permissions';
import { useAuthToken } from '@/lib/use-auth-token';

const SESSION_SYNC_TTL_MS = 60_000;

let lastSyncedAt = 0;
let inFlightSync: Promise<void> | null = null;

function isTestEnv(): boolean {
  return typeof process !== 'undefined' && process.env.NODE_ENV === 'test';
}

function toSessionUser(candidate: Partial<ClientSessionUser> | null | undefined): ClientSessionUser | null {
  if (!candidate?.id || !candidate?.role) return null;
  return {
    id: String(candidate.id),
    email: typeof candidate.email === 'string' ? candidate.email : '',
    name: typeof candidate.name === 'string' ? candidate.name : '',
    role: String(candidate.role),
    departmentId: candidate.departmentId ?? null,
    isManager: Boolean(candidate.isManager),
  };
}

function isSameUserProfile(a: SessionUser | null, b: ClientSessionUser): boolean {
  if (!a) return false;
  return (
    a.id === b.id &&
    a.email === b.email &&
    a.name === b.name &&
    a.role === b.role &&
    Boolean(a.isManager) === Boolean(b.isManager)
  );
}

async function silentlyVerifyOrRefreshSession(currentUser: SessionUser | null): Promise<void> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return;

  try {
    const profileRes = await fetch('/api/auth/profile', {
      method: 'GET',
      credentials: 'include',
    });

    if (profileRes.ok) {
      const profileData = toSessionUser(await profileRes.json().catch(() => null));
      if (profileData && !isSameUserProfile(currentUser, profileData)) {
        markAuthenticated(profileData);
      }
      return;
    }

    if (profileRes.status !== 401) {
      return;
    }

    // Short-lived access token likely expired between visits; silently refresh via HttpOnly cookie.
    const refreshRes = await fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
    });

    if (refreshRes.ok) {
      const refreshPayload = (await refreshRes.json().catch(() => null)) as {
        user?: Partial<ClientSessionUser>;
      } | null;
      const refreshedUser = toSessionUser(refreshPayload?.user);
      if (refreshedUser) {
        markAuthenticated(refreshedUser);
      } else {
        markAuthenticated();
      }
      return;
    }

    // Refresh token was explicitly rejected or expired — clear stale local UI hints without redirecting.
    if (refreshRes.status === 401) {
      clearLocalSessionState();
    }
  } catch {
    // Ignore transient network failures or offline state so valid returning sessions stay intact.
  }
}

export function getPortalProfileHref(role: string | null): string {
  switch (role) {
    case 'ADMIN':
      return '/admin/profile';
    case 'STAFF':
      return '/department/profile';
    case 'UNION_PRESIDENT':
      return '/union-studio';
    default:
      return '/student/profile';
  }
}

export function getPortalRoleLabel(role: string | null, isManager: boolean): string {
  switch (role) {
    case 'ADMIN':
      return 'Administrator';
    case 'STAFF':
      return isManager ? 'Department Manager' : 'Facility Staff';
    case 'UNION_PRESIDENT':
      return 'Union Studio';
    case 'STUDENT':
      return 'Student Portal';
    default:
      return 'Signed In';
  }
}

/**
 * Hydration-safe session state for public marketing pages.
 * Detects returning signed-in users via `SessionProvider` + `sc_auth_present` cookie
 * and silently refreshes expired access tokens without triggering `/login` redirects.
 */
export function useLandingAuthSession() {
  const { user, role, isManager } = useSession();
  const authToken = useAuthToken();

  const isAuthenticated = Boolean(user || authToken);
  const resolvedRole = (role ?? null) as Role | null;
  const dashboardHref =
    resolvedRole && resolvedRole in PORTAL_HOME_BY_ROLE
      ? PORTAL_HOME_BY_ROLE[resolvedRole]
      : '/student/dashboard';
  const profileHref = getPortalProfileHref(resolvedRole);
  const roleLabel = getPortalRoleLabel(resolvedRole, isManager);

  useEffect(() => {
    if (!isAuthenticated) {
      lastSyncedAt = 0;
      return;
    }

    const now = Date.now();
    if (!isTestEnv() && user && now - lastSyncedAt < SESSION_SYNC_TTL_MS) {
      return;
    }

    if (!inFlightSync) {
      inFlightSync = silentlyVerifyOrRefreshSession(user)
        .then(() => {
          lastSyncedAt = Date.now();
        })
        .finally(() => {
          inFlightSync = null;
        });
    }
  }, [isAuthenticated, user]);

  return {
    user,
    role: resolvedRole,
    isManager,
    isAuthenticated,
    dashboardHref,
    profileHref,
    roleLabel,
  };
}
