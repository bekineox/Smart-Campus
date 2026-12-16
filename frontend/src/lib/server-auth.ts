import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  ACCESS_TOKEN_COOKIE,
  COOKIE_AUTH_TOKEN_MARKER,
  type AuthenticatedUser,
} from '@smart-campus/shared';

const ROLE_DASHBOARD_HOME: Record<string, string> = {
  ADMIN: '/admin/dashboard',
  STAFF: '/department/dashboard',
  STUDENT: '/student/dashboard',
  UNION_PRESIDENT: '/union-studio',
};

function getBackendBaseUrl(): string {
  return (process.env.BACKEND_URL || 'http://127.0.0.1:4000').replace(/\/+$/, '');
}

async function fetchUserFromBackend(token: string): Promise<AuthenticatedUser | null> {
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
    return data as AuthenticatedUser;
  } catch {
    return null;
  }
}

/**
 * Server-side route guard for manager-only `/department/*` Server Component pages.
 * Redirects authenticated non-manager staff and non-staff roles before streaming HTML.
 * If the short-lived access cookie is absent or expired, falls through so client
 * `PortalShell` can attempt seamless refresh-token recovery before redirecting.
 */
export async function enforceServerDepartmentManager(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!token || token === COOKIE_AUTH_TOKEN_MARKER || token === 'null' || token === 'undefined') {
    return;
  }

  const user = await fetchUserFromBackend(token);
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
