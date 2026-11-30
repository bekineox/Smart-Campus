import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  ACCESS_TOKEN_COOKIE,
  COOKIE_AUTH_TOKEN_MARKER,
  userFromAccessToken,
} from '@/lib/auth';

const ROLE_DASHBOARD_HOME: Record<string, string> = {
  ADMIN: '/admin/dashboard',
  STAFF: '/department/dashboard',
  STUDENT: '/student/dashboard',
};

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

  const user = await userFromAccessToken(token);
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
