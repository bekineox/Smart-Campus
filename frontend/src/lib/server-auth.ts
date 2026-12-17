import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  ACCESS_TOKEN_COOKIE,
  COOKIE_AUTH_TOKEN_MARKER,
  type AuthenticatedUser,
} from '@smart-campus/shared';

export type ServerSessionUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  departmentId: string | null;
  isManager: boolean;
};

export type PortalRole = 'ADMIN' | 'STAFF' | 'STUDENT' | 'UNION_PRESIDENT';

const ROLE_DASHBOARD_HOME: Record<string, string> = {
  ADMIN: '/admin/dashboard',
  STAFF: '/department/dashboard',
  STUDENT: '/student/dashboard',
  UNION_PRESIDENT: '/union-studio',
};

function getBackendBaseUrl(): string {
  return (process.env.BACKEND_URL || 'http://127.0.0.1:4000').replace(/\/+$/, '');
}

async function readAccessToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!token || token === COOKIE_AUTH_TOKEN_MARKER || token === 'null' || token === 'undefined') {
    return undefined;
  }
  return token;
}

async function fetchUserFromBackend(token: string): Promise<ServerSessionUser | null> {
  try {
    const response = await fetch(`${getBackendBaseUrl()}/api/auth/profile`, {
      method: 'GET',
      headers: {
        Cookie: `${ACCESS_TOKEN_COOKIE}=${token}`,
      },
      cache: 'no-store',
    });
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as Partial<AuthenticatedUser> | null;
    if (!data?.id || !data.role) {
      return null;
    }
    // Pass only serializable, non-sensitive session fields to client components.
    return {
      id: String(data.id),
      email: typeof data.email === 'string' ? data.email : '',
      name: typeof data.name === 'string' ? data.name : '',
      role: String(data.role),
      departmentId: data.departmentId ?? null,
      isManager: Boolean(data.isManager),
    };
  } catch {
    return null;
  }
}

/**
 * Resolves the authenticated portal user on the server from the HttpOnly access
 * cookie. Returns `null` when the cookie is absent, expired, or the backend is
 * unreachable so the client `PortalShell` can fall back to refresh-token recovery.
 *
 * Wrapped in React `cache` so a layout and any page-level server guard share a
 * single `/api/auth/profile` round-trip per request.
 */
export const getServerAuthenticatedUser = cache(async (): Promise<ServerSessionUser | null> => {
  const token = await readAccessToken();
  if (!token) {
    return null;
  }
  return fetchUserFromBackend(token);
});

/**
 * Server-side role guard for portal layouts. When the access token is valid and
 * the role is not allowed for this portal, redirect before HTML is streamed.
 * When no verified user is available (expired access cookie), defer to the
 * client fallback guard in `PortalShell`.
 */
export function enforceServerPortalRole(
  user: ServerSessionUser | null,
  requiredRole: PortalRole | ReadonlyArray<PortalRole>,
): void {
  if (!user) {
    return;
  }
  const allowed = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
  if (!allowed.includes(user.role as PortalRole)) {
    redirect(ROLE_DASHBOARD_HOME[user.role] ?? '/login');
  }
}

/**
 * Server-side route guard for manager-only `/department/*` Server Component pages.
 * Redirects authenticated non-manager staff and non-staff roles before streaming HTML.
 * If the short-lived access cookie is absent or expired, falls through so client
 * `PortalShell` can attempt seamless refresh-token recovery before redirecting.
 */
export async function enforceServerDepartmentManager(): Promise<void> {
  const user = await getServerAuthenticatedUser();
  if (!user) {
    return;
  }

  if (user.role !== 'STAFF') {
    redirect(ROLE_DASHBOARD_HOME[user.role] ?? '/login');
  }

  if (!user.isManager) {
    redirect('/department/dashboard');
  }
}
