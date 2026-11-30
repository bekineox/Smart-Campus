/**
 * Navigation Configuration — Single source of truth for sidebar navigation.
 *
 * This configuration drives the sidebar rendering for all roles.
 * Navigation is defined as data, rendered generically — never hardcoded JSX.
 */

import {
  LayoutDashboard,
  List,
  Building2,
  Users,
  Megaphone,
  BarChart3,
  Shield,
  Wrench,
  GraduationCap,
  Settings,
  PlusCircle,
  FileText,
  ClipboardList,
  Bell,
  CalendarClock,
  QrCode,
  ShieldCheck,
  Route,
  type LucideIcon,
} from 'lucide-react';

import type { Permission } from '@/lib/permissions';

// ─── Types ───────────────────────────────────────────────────────────────────

export type NavItem = {
  /** Display label in the sidebar */
  label: string;
  /** Route path — used for navigation and active state matching */
  href: string;
  /** Lucide icon component */
  icon: LucideIcon;
  /** If true, only exact pathname matches highlight this item (default: prefix match) */
  exact?: boolean;
  /** Permission required to see this item (future RBAC — not enforced yet) */
  permission?: Permission;
  /** Keyboard shortcut hint, e.g. "G then D" */
  shortcut?: string;
};

export type NavGroup = {
  /** Section header label (rendered as uppercase muted text) */
  label: string;
  /** Navigation items within this group */
  items: NavItem[];
};

export type PortalConfig = {
  /** Icon displayed in the sidebar logo area */
  logoIcon: LucideIcon;
  /** Portal name displayed next to the logo */
  logoText: string;
  /** Settings page path for the footer link */
  settingsHref: string;
  /** Profile page path for the user menu */
  profileHref: string;
  /** Navigation groups displayed in the sidebar */
  groups: NavGroup[];
};

// ─── Admin Navigation ────────────────────────────────────────────────────────

const adminNavigation: PortalConfig = {
  logoIcon: Shield,
  logoText: 'Admin Portal',
  settingsHref: '/admin/profile',
  profileHref: '/admin/profile',
  groups: [
    {
      label: 'Overview',
      items: [
        {
          label: 'Dashboard',
          href: '/admin/dashboard',
          icon: LayoutDashboard,
          exact: true,
          shortcut: 'G then D',
        },
      ],
    },
    {
      label: 'Operations',
      items: [
        {
          label: 'Issues',
          href: '/admin/issues',
          icon: List,
          permission: 'issues:view-all',
          shortcut: 'G then I',
        },
        {
          label: 'Routing & SLA',
          href: '/admin/assignments',
          icon: Route,
          permission: 'issues:view-all',
        },
        {
          label: 'Departments',
          href: '/admin/departments',
          icon: Building2,
          permission: 'departments:manage',
        },
        {
          label: 'Preventive Care',
          href: '/admin/preventive',
          icon: CalendarClock,
          permission: 'issues:view-all',
        },
        {
          label: 'QR Room Stickers',
          href: '/admin/qr-stickers',
          icon: QrCode,
          permission: 'issues:view-all',
        },
      ],
    },
    {
      label: 'People',
      items: [
        {
          label: 'Users',
          href: '/admin/users',
          icon: Users,
          permission: 'users:manage',
          shortcut: 'G then U',
        },
      ],
    },
    {
      label: 'Communication',
      items: [
        {
          label: 'Announcements',
          href: '/admin/announcements',
          icon: Megaphone,
          permission: 'announcements:manage',
        },
      ],
    },
    {
      label: 'Insights',
      items: [
        {
          label: 'Analytics',
          href: '/admin/analytics',
          icon: BarChart3,
          permission: 'analytics:view',
          shortcut: 'G then A',
        },
        {
          label: 'Audit Logs',
          href: '/admin/audit-logs',
          icon: ShieldCheck,
          permission: 'analytics:view',
          shortcut: 'G then L',
        },
      ],
    },
  ],
};

// ─── Staff Navigation ────────────────────────────────────────────────────────

const staffNavigation: PortalConfig = {
  logoIcon: Wrench,
  logoText: 'Staff Portal',
  settingsHref: '/department/profile',
  profileHref: '/department/profile',
  groups: [
    {
      label: 'Overview',
      items: [
        {
          label: 'Dashboard',
          href: '/department/dashboard',
          icon: LayoutDashboard,
          exact: true,
          shortcut: 'G then D',
        },
      ],
    },
    {
      label: 'Work Queue',
      items: [
        {
          label: 'Work Queue',
          href: '/department/issues',
          icon: ClipboardList,
          permission: 'issues:view-assigned',
          shortcut: 'G then I',
        },
      ],
    },
    {
      label: 'Insights',
      items: [
        {
          label: 'My Analytics',
          href: '/department/analytics',
          icon: BarChart3,
          permission: 'analytics:view',
          shortcut: 'G then A',
        },
      ],
    },
    {
      label: 'Updates',
      items: [
        {
          label: 'Notifications',
          href: '/department/notifications',
          icon: Bell,
          shortcut: 'G then N',
        },
      ],
    },
  ],
};

/** Team group injected for department managers */
const staffManagerTeamGroup: NavGroup = {
  label: 'Team',
  items: [
    {
      label: 'Team & Workload',
      href: '/department/team',
      icon: Users,
      permission: 'issues:view-all',
      shortcut: 'G then T',
    },
    {
      label: 'Preventive Care',
      href: '/department/preventive',
      icon: CalendarClock,
      permission: 'issues:view-all',
      shortcut: 'G then P',
    },
    {
      label: 'QR Room Stickers',
      href: '/department/qr-stickers',
      icon: QrCode,
      permission: 'issues:view-all',
    },
  ],
};

// ─── Student Navigation ──────────────────────────────────────────────────────

/**
 * Routes under /department that require `isManager === true`.
 * `/department/qr-stickers` uses exact matching so all technicians can still
 * open `/department/qr-stickers/preview` after scanning a room QR code.
 */
export const STAFF_MANAGER_ROUTES: ReadonlyArray<{ href: string; exact?: boolean }> =
  staffManagerTeamGroup.items.map((item) => ({
    href: item.href,
    ...(item.href === '/department/qr-stickers' ? { exact: true } : {}),
  }));

export function isStaffManagerOnlyRoute(pathname: string): boolean {
  return STAFF_MANAGER_ROUTES.some((route) =>
    isRouteActive(pathname, route.href, route.exact),
  );
}

const studentNavigation: PortalConfig = {
  logoIcon: GraduationCap,
  logoText: 'Student Portal',
  settingsHref: '/student/profile',
  profileHref: '/student/profile',
  groups: [
    {
      label: 'Overview',
      items: [
        {
          label: 'Dashboard',
          href: '/student/dashboard',
          icon: LayoutDashboard,
          exact: true,
          shortcut: 'G then D',
        },
      ],
    },
    {
      label: 'Reporting',
      items: [
        {
          label: 'Report Issue',
          href: '/student/report-issue',
          icon: PlusCircle,
          permission: 'issues:create',
          shortcut: 'G then R',
        },
        {
          label: 'My Reports',
          href: '/student/my-reports',
          icon: FileText,
          permission: 'issues:view-own',
          shortcut: 'G then M',
        },
      ],
    },
    {
      label: 'Campus',
      items: [
        {
          label: 'All Issues',
          href: '/student/issues',
          icon: List,
          shortcut: 'G then I',
        },
      ],
    },
    {
      label: 'Updates',
      items: [
        {
          label: 'Notifications',
          href: '/student/notifications',
          icon: Bell,
          shortcut: 'G then N',
        },
      ],
    },
  ],
};

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Injects manager-specific items or groups into a staff navigation configuration.
 */
export function injectManagerExtras(baseConfig: PortalConfig, extras: NavItem[]): PortalConfig {
  const hasWorkQueue = baseConfig.groups.some((g) => g.label === 'Work Queue');
  if (hasWorkQueue) {
    const groups = [...baseConfig.groups];
    const queueIdx = groups.findIndex((g) => g.label === 'Work Queue');
    groups.splice(queueIdx + 1, 0, {
      label: 'Team',
      items: extras,
    });
    return { ...baseConfig, groups };
  }

  return {
    ...baseConfig,
    groups: baseConfig.groups.map((group) => {
      if (group.label !== 'Department') return group;

      const assignedIdx = group.items.findIndex(
        (item) => item.href === '/department/assigned-issues',
      );
      const insertAt = assignedIdx >= 0 ? assignedIdx + 1 : group.items.length;
      const items = [...group.items];
      items.splice(insertAt, 0, ...extras);

      return { ...group, items };
    }),
  };
}

export function getNavigationForRole(
  role: string | null | undefined,
  options?: { isManager?: boolean },
): PortalConfig {
  const normalizedRole = String(role ?? 'STUDENT').toUpperCase();

  switch (normalizedRole) {
    case 'ADMIN':
      return adminNavigation;

    case 'STAFF': {
      if (!options?.isManager) return staffNavigation;
      const managerConfig = injectManagerExtras(staffNavigation, staffManagerTeamGroup.items);
      return {
        ...managerConfig,
        groups: managerConfig.groups.map((group) =>
          group.label === 'Insights'
            ? {
                ...group,
                items: group.items.map((item) =>
                  item.href === '/department/analytics'
                    ? { ...item, label: 'Department Analytics' }
                    : item
                ),
              }
            : group
        ),
      };
    }

    default:
      return studentNavigation;
  }
}

/**
 * Settings icon — exported for use in the sidebar footer.
 */
export const SettingsIcon = Settings;

/**
 * Check whether a navigation route is currently active.
 *
 * Uses exact match for items with `exact: true`,
 * otherwise prefix match with trailing-slash boundary
 * to prevent false positives (e.g. /admin/users-settings matching /admin/users).
 */
export function isRouteActive(pathname: string, href: string, exact?: boolean): boolean {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
