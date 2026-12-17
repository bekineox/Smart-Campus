'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  Bell,
  ClipboardList,
  FileText,
  LayoutDashboard,
  List,
  Menu,
  PlusCircle,
  type LucideIcon,
} from 'lucide-react';
import { useSession } from '@/components/providers/session-provider';
import { useSidebar } from '@/components/layout/sidebar-context';
import { isRouteActive } from '@/lib/navigation.config';
import { cn } from '@/lib/utils';

type MobileTab = {
  label: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
};

const STUDENT_TABS: ReadonlyArray<MobileTab> = [
  { label: 'Home', href: '/student/dashboard', icon: LayoutDashboard, exact: true },
  { label: 'Report', href: '/student/report-issue', icon: PlusCircle },
  { label: 'Reports', href: '/student/my-reports', icon: FileText },
  { label: 'Issues', href: '/student/issues', icon: List },
  { label: 'Alerts', href: '/student/notifications', icon: Bell },
];

const STAFF_TABS: ReadonlyArray<MobileTab> = [
  { label: 'Home', href: '/department/dashboard', icon: LayoutDashboard, exact: true },
  { label: 'Queue', href: '/department/issues', icon: ClipboardList },
  { label: 'Analytics', href: '/department/analytics', icon: BarChart3 },
  { label: 'Alerts', href: '/department/notifications', icon: Bell },
];

/**
 * Thumb-reachable bottom tab bar for mobile student and staff portals.
 * Sits above the safe-area inset and keeps the off-canvas sidebar for the full
 * navigation tree (staff get an explicit "More" tab that opens it).
 */
export function MobileTabBar() {
  const pathname = usePathname() || '';
  const { role } = useSession();
  const { isMobile, setMobileOpen } = useSidebar();

  if (!isMobile) return null;

  const normalizedRole = String(role ?? '').toUpperCase();
  const isStudent = normalizedRole === 'STUDENT';
  const isStaff = normalizedRole === 'STAFF';
  if (!isStudent && !isStaff) return null;

  const tabs = isStudent ? STUDENT_TABS : STAFF_TABS;

  return (
    <nav
      aria-label={isStudent ? 'Student portal mobile navigation' : 'Staff portal mobile navigation'}
      className="mobile-tab-bar fixed inset-x-0 bottom-0 z-40 border-t border-border bg-popover/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(9,9,13,0.08)] backdrop-blur-xl backdrop-saturate-150 md:hidden print:hidden"
    >
      <ul role="list" className="flex items-stretch">
        {tabs.map((tab) => {
          const active = isRouteActive(pathname, tab.href, tab.exact);
          const Icon = tab.icon;
          return (
            <li key={tab.href} className="min-w-0 flex-1">
              <Link
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex h-14 w-full flex-col items-center justify-center gap-1 px-1 text-[12px] font-medium leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                  active
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-0.5 w-8 rounded-full bg-primary"
                  />
                )}
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="truncate">{tab.label}</span>
              </Link>
            </li>
          );
        })}
        {isStaff && (
          <li className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex h-14 w-full flex-col items-center justify-center gap-1 px-1 text-[12px] font-medium leading-none text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              aria-label="Open more staff navigation"
            >
              <Menu className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>More</span>
            </button>
          </li>
        )}
      </ul>
    </nav>
  );
}
