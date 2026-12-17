'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2, ShieldAlert } from 'lucide-react';
import Sidebar from '@/components/layout/sidebar';
import Topbar from '@/components/layout/topbar';
import { MobileTabBar } from '@/components/layout/mobile-tab-bar';
import { cn } from '@/lib/utils';
import {
  SessionProvider,
  type SessionUser,
} from '@/components/providers/session-provider';
import {
  PortalTopbarProvider,
  usePortalTopbarHeader,
} from '@/components/layout/portal-topbar-context';
import {
  useSidebar,
  SIDEBAR_WIDTH,
  SIDEBAR_COLLAPSED_WIDTH,
} from '@/components/layout/sidebar-context';
import { fetchWithAuth, markAuthenticated } from '@/lib/api';
import { buildLoginRedirectUrl } from '@/lib/auth-redirect';
import {
  getRequiredPermissionForRoute,
  isRouteActive,
  PORTAL_HOME_BY_ROLE,
} from '@/lib/navigation.config';
import { hasPermission } from '@/lib/permissions';

type PortalRole = 'ADMIN' | 'STAFF' | 'STUDENT' | 'UNION_PRESIDENT';

const ROLE_DASHBOARD_HOME = PORTAL_HOME_BY_ROLE;

interface ManagerRouteRule {
  href: string;
  exact?: boolean;
}

interface PortalShellProps {
  requiredRole: PortalRole | ReadonlyArray<PortalRole>;
  maxWidth?: boolean;
  managerOnlyRoutes?: ReadonlyArray<ManagerRouteRule>;
  nonManagerFallbackRoute?: string;
  /**
   * Server-verified user resolved in the portal layout via the HttpOnly access
   * cookie. When present, the shell paints immediately with no client spinner
   * or `/api/auth/profile` round-trip; when null (expired access cookie), the
   * existing client verification + refresh-token recovery flow runs instead.
   */
  initialUser?: SessionUser | null;
  children: React.ReactNode;
}

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function isRoleAllowed(role: string, required: PortalRole | ReadonlyArray<PortalRole>): boolean {
  return Array.isArray(required) ? required.includes(role as PortalRole) : role === required;
}

/** Single persistent portal topbar; reads title/subtitle registered by the active page. */
function PortalShellTopbar() {
  const { title, subtitle } = usePortalTopbarHeader();
  return <Topbar title={title} subtitle={subtitle} />;
}

/**
 * Shared authenticated portal layout shell (Mica Sidebar + elevated workspace panel + role-verified session guard).
 */
export function PortalShell({
  requiredRole,
  maxWidth = false,
  managerOnlyRoutes,
  nonManagerFallbackRoute,
  initialUser = null,
  children,
}: PortalShellProps) {
  const router = useRouter();
  const routerRef = useRef(router);
  useEffect(() => {
    routerRef.current = router;
  }, [router]);
  const pathname = usePathname() || '';
  const { collapsed, isMobile } = useSidebar();

  const [clientAccess, setClientAccess] = useState<{
    role: string;
    isManager: boolean;
  } | null>(null);

  const serverAccess = useMemo<{ role: string; isManager: boolean } | null>(() => {
    if (!initialUser) return null;
    return { role: initialUser.role, isManager: Boolean(initialUser.isManager) };
  }, [initialUser]);

  const verifiedAccess = clientAccess ?? serverAccess;

  // Keep localStorage/session consumers aligned with the server-hydrated user
  // before first paint (fresh browser sessions may have cookies but no localStorage).
  useIsomorphicLayoutEffect(() => {
    if (initialUser) {
      markAuthenticated(initialUser);
    }
  }, [initialUser]);

  const isManagerOnlyPath = Boolean(
    managerOnlyRoutes?.some((route) => isRouteActive(pathname, route.href, route.exact)),
  );
  const requiredPermission = getRequiredPermissionForRoute(pathname);

  useEffect(() => {
    // Server-verified hydration: render immediately; client verification is fallback only.
    if (initialUser) {
      return;
    }

    let cancelled = false;

    const getLoginUrl = () => {
      const path = typeof window !== 'undefined' ? window.location.pathname : '';
      const search = typeof window !== 'undefined' ? window.location.search : '';
      return buildLoginRedirectUrl(`${path}${search}`);
    };

    async function verifySession() {
      const response = await fetchWithAuth('/api/auth/profile', {
        credentials: 'include',
      });
      if (!response.ok) {
        routerRef.current.push(getLoginUrl());
        return;
      }
      const profile = await response.json();
      if (cancelled) return;
      const isManager = Boolean(profile.isManager);
      markAuthenticated(profile);
      setClientAccess({ role: profile.role, isManager });
    }

    verifySession().catch(() => routerRef.current.push(getLoginUrl()));
    return () => {
      cancelled = true;
    };
  }, [requiredRole, initialUser]);

  useEffect(() => {
    if (!verifiedAccess) return;

    if (!isRoleAllowed(verifiedAccess.role, requiredRole)) {
      const homeRoute = ROLE_DASHBOARD_HOME[verifiedAccess.role as PortalRole] ?? '/login';
      routerRef.current.replace(homeRoute);
      return;
    }

    const lacksPermission =
      Boolean(requiredPermission) &&
      !hasPermission(verifiedAccess.role, requiredPermission!, {
        isManager: verifiedAccess.isManager,
      });

    const defaultRole = Array.isArray(requiredRole) ? requiredRole[0] : requiredRole;
    if ((isManagerOnlyPath && !verifiedAccess.isManager) || lacksPermission) {
      routerRef.current.replace(nonManagerFallbackRoute ?? ROLE_DASHBOARD_HOME[defaultRole]);
    }
  }, [verifiedAccess, requiredRole, isManagerOnlyPath, requiredPermission, nonManagerFallbackRoute]);

  const marginLeft = isMobile
    ? 0
    : collapsed
      ? SIDEBAR_COLLAPSED_WIDTH
      : SIDEBAR_WIDTH;

  const hasMobileTabBar =
    verifiedAccess?.role === 'STUDENT' || verifiedAccess?.role === 'STAFF';

  const isCheckingAccess = verifiedAccess === null;
  const isDeniedRoleAccess =
    verifiedAccess !== null && !isRoleAllowed(verifiedAccess.role, requiredRole);
  const isDeniedPermissionAccess =
    verifiedAccess !== null &&
    Boolean(requiredPermission) &&
    !hasPermission(verifiedAccess.role, requiredPermission!, {
      isManager: verifiedAccess.isManager,
    });
  const isDeniedManagerAccess =
    isDeniedRoleAccess ||
    isDeniedPermissionAccess ||
    (isManagerOnlyPath &&
      verifiedAccess !== null &&
      (!isRoleAllowed(verifiedAccess.role, requiredRole) || !verifiedAccess.isManager));

  const content = isCheckingAccess ? (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="flex items-center gap-2 font-mono text-[13px] font-medium text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-signal)]" />
        {isManagerOnlyPath ? 'Verifying manager access...' : 'Verifying session...'}
      </div>
    </div>
  ) : isDeniedManagerAccess ? (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="mica-surface max-w-sm space-y-2 rounded-lg p-6 text-center">
        <ShieldAlert className="mx-auto h-6 w-6 text-amber-500" />
        <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
          {isManagerOnlyPath ? 'Manager access required' : 'Access restricted'}
        </h2>
        <p className="text-[13px] text-muted-foreground">
          {isDeniedRoleAccess
            ? 'Redirecting you to your portal workspace...'
            : 'Redirecting you back to your department workspace...'}
        </p>
      </div>
    </div>
  ) : (
    children
  );

  return (
    <SessionProvider initialUser={initialUser}>
      <PortalTopbarProvider>
        <div className="flex min-h-screen bg-background">
          <Sidebar />
          <main
            className="min-w-0 flex-1 transition-[margin-left] duration-200 ease-[var(--ease-fluent)] md:pt-1.5 md:pr-1.5 print:!m-0 print:!p-0"
            style={{ marginLeft }}
          >
            <div
              className={cn(
                'min-h-screen bg-[#FAFAFB] dark:bg-[#0D0D12] md:min-h-[calc(100vh-0.375rem)] md:rounded-tl-xl md:rounded-tr-lg md:border-t md:border-r md:border-l md:border-border md:shadow-[inset_0_1px_0_var(--specular-edge)] print:border-0 print:bg-white',
                hasMobileTabBar && 'max-md:pb-[calc(4rem+env(safe-area-inset-bottom))] print:pb-0',
              )}
              style={
                hasMobileTabBar
                  ? ({
                      '--mobile-action-dock-bottom':
                        'calc(3.5rem + env(safe-area-inset-bottom))',
                    } as React.CSSProperties)
                  : undefined
              }
            >
              <PortalShellTopbar />
              {maxWidth ? (
                <div className="mx-auto w-full max-w-[1440px]">{content}</div>
              ) : (
                content
              )}
            </div>
          </main>
          <MobileTabBar />
        </div>
      </PortalTopbarProvider>
    </SessionProvider>
  );
}
