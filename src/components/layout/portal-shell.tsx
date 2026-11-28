'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/layout/sidebar';
import {
  useSidebar,
  SIDEBAR_WIDTH,
  SIDEBAR_COLLAPSED_WIDTH,
} from '@/components/layout/sidebar-context';
import { fetchWithAuth, markAuthenticated } from '@/lib/api';

type PortalRole = 'ADMIN' | 'STAFF' | 'STUDENT';

const ROLE_DASHBOARD_HOME: Record<PortalRole, string> = {
  ADMIN: '/admin/dashboard',
  STAFF: '/department/dashboard',
  STUDENT: '/student/dashboard',
};

interface PortalShellProps {
  requiredRole: PortalRole;
  maxWidth?: boolean;
  children: React.ReactNode;
}

/**
 * Shared authenticated portal layout shell (Sidebar + role-verified session guard).
 */
export function PortalShell({
  requiredRole,
  maxWidth = false,
  children,
}: PortalShellProps) {
  const router = useRouter();
  const { collapsed, isMobile } = useSidebar();

  useEffect(() => {
    let cancelled = false;

    async function verifySession() {
      const response = await fetchWithAuth('/api/auth/profile', {
        credentials: 'include',
      });
      if (!response.ok) {
        router.push('/login');
        return;
      }
      const profile = await response.json();
      if (cancelled) return;
      if (profile.role !== requiredRole) {
        const homeRoute = ROLE_DASHBOARD_HOME[profile.role as PortalRole] ?? '/login';
        router.replace(homeRoute);
        return;
      }
      markAuthenticated(profile);
    }

    verifySession().catch(() => router.push('/login'));
    return () => {
      cancelled = true;
    };
  }, [router, requiredRole]);

  const marginLeft = isMobile
    ? 0
    : collapsed
      ? SIDEBAR_COLLAPSED_WIDTH
      : SIDEBAR_WIDTH;

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main
        className="flex-1 transition-[margin-left] duration-200 ease-out print:!ml-0"
        style={{ marginLeft }}
      >
        {maxWidth ? (
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        ) : (
          children
        )}
      </main>
    </div>
  );
}
