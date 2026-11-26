import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const hasAuthCookie =
    request.cookies.has('sc_access_token') ||
    request.cookies.has('sc_refresh_token') ||
    request.cookies.has('sc_auth_present');

  if (!hasAuthCookie) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/department/:path*', '/student/:path*'],
};
