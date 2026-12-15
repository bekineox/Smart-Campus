export const ROLE_HOME: Record<string, string> = {
  ADMIN: '/admin/dashboard',
  STAFF: '/department/dashboard',
  STUDENT: '/student/dashboard',
  UNION_PRESIDENT: '/union-studio',
};

/**
 * Validates that a redirect target is a safe relative application path
 * (blocks open redirects such as protocol-relative `//evil.com` or `https://`).
 */
export function sanitizeAuthRedirectPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return null;
  }
  if (
    trimmed === '/login' ||
    trimmed.startsWith('/login?') ||
    trimmed === '/register' ||
    trimmed.startsWith('/register?')
  ) {
    return null;
  }
  return trimmed;
}

export function buildLoginRedirectUrl(targetPathAndQuery?: string | null): string {
  const safeTarget = sanitizeAuthRedirectPath(targetPathAndQuery);
  if (!safeTarget || safeTarget === '/') {
    return '/login';
  }
  return `/login?redirect=${encodeURIComponent(safeTarget)}`;
}

export function buildRegisterRedirectUrl(targetPathAndQuery?: string | null): string {
  const safeTarget = sanitizeAuthRedirectPath(targetPathAndQuery);
  if (!safeTarget || safeTarget === '/') {
    return '/register';
  }
  return `/register?redirect=${encodeURIComponent(safeTarget)}`;
}

export function resolvePostAuthDestination(
  role?: string,
  explicitRedirect?: string | null
): string {
  const defaultHome = ROLE_HOME[role ?? ''] ?? '/student/dashboard';
  const rawRedirect =
    explicitRedirect !== undefined
      ? explicitRedirect
      : typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('redirect')
        : null;

  const safeRedirect = sanitizeAuthRedirectPath(rawRedirect);
  if (!safeRedirect) {
    return defaultHome;
  }

  if (safeRedirect === '/report-issue' || safeRedirect.startsWith('/report-issue?')) {
    return safeRedirect;
  }

  if (safeRedirect.startsWith('/admin') && role !== 'ADMIN') {
    return defaultHome;
  }
  if (
    safeRedirect.startsWith('/union-studio') &&
    role !== 'UNION_PRESIDENT' &&
    role !== 'ADMIN'
  ) {
    return defaultHome;
  }
  if (safeRedirect.startsWith('/department') && role !== 'STAFF') {
    return defaultHome;
  }
  if (safeRedirect.startsWith('/student') && role !== 'STUDENT') {
    return defaultHome;
  }

  return safeRedirect;
}
