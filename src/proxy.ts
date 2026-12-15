import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { buildLoginRedirectUrl } from '@/lib/auth-redirect';
import { verifyAccessTokenEdge } from '@/lib/edge-jwt';
import {
  getRequiredPermissionForRoute,
  getRequiredRoleForPortalPath,
  PORTAL_HOME_BY_ROLE,
} from '@/lib/navigation.config';
import { hasPermission, type Role } from '@/lib/permissions';

function redirectToLogin(request: NextRequest, clearAccessToken = false) {
  const target = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  const response = NextResponse.redirect(
    new URL(buildLoginRedirectUrl(target), request.url)
  );
  if (clearAccessToken) {
    response.cookies.delete('sc_access_token');
  }
  return response;
}

export async function proxy(request: NextRequest) {
  const accessToken = request.cookies.get('sc_access_token')?.value;
  const refreshToken = request.cookies.get('sc_refresh_token')?.value;
  const hasAuthCookie =
    Boolean(accessToken) ||
    Boolean(refreshToken) ||
    request.cookies.has('sc_auth_present');

  if (!hasAuthCookie) {
    return redirectToLogin(request);
  }

  const pathname = request.nextUrl.pathname;
  const requiredRole = getRequiredRoleForPortalPath(pathname);

  if (accessToken) {
    const verified = await verifyAccessTokenEdge(accessToken);

    if (verified.status === 'invalid') {
      // Fail closed if the access token signature or format is tampered, unless a valid refresh token can re-issue
      if (!refreshToken) {
        return redirectToLogin(request, true);
      }
      return NextResponse.next();
    }

    if (verified.status === 'valid') {
      const tokenRole = String(verified.payload.role ?? '').toUpperCase() as Role;
      const isRecognizedRole =
        tokenRole === 'ADMIN' ||
        tokenRole === 'STAFF' ||
        tokenRole === 'STUDENT' ||
        tokenRole === 'UNION_PRESIDENT';

      if (!isRecognizedRole) {
        return redirectToLogin(request, true);
      }

      const roleAllowed =
        !requiredRole ||
        tokenRole === requiredRole ||
        (requiredRole === 'UNION_PRESIDENT' && tokenRole === 'ADMIN');

      if (!roleAllowed) {
        const home = PORTAL_HOME_BY_ROLE[tokenRole] ?? '/login';
        return NextResponse.redirect(new URL(home, request.url));
      }

      // Enforce fine-grained permission check for non-STAFF-manager routes at Edge level
      // (STAFF manager flags live in DB and are verified inside PortalShell & API routes)
      const requiredPermission = getRequiredPermissionForRoute(pathname);
      if (
        requiredPermission &&
        tokenRole !== 'STAFF' &&
        !hasPermission(tokenRole, requiredPermission)
      ) {
        const home = PORTAL_HOME_BY_ROLE[tokenRole] ?? '/login';
        return NextResponse.redirect(new URL(home, request.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/department/:path*', '/student/:path*', '/union-studio/:path*'],
};
