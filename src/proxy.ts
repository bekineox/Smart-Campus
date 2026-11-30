import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { buildLoginRedirectUrl } from '@/lib/auth-redirect';

export function proxy(request: NextRequest) {
  const hasAuthCookie =
    request.cookies.has('sc_access_token') ||
    request.cookies.has('sc_refresh_token') ||
    request.cookies.has('sc_auth_present');

  if (!hasAuthCookie) {
    const target = `${request.nextUrl.pathname}${request.nextUrl.search}`;
    return NextResponse.redirect(
      new URL(buildLoginRedirectUrl(target), request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/department/:path*', '/student/:path*'],
};
