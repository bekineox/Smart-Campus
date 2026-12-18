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
  Home,
  Info,
  LifeBuoy,
  Sparkles,
  Bookmark,
  type LucideIcon,
} from 'lucide-react';

import { hasPermission, type Permission, type Role } from '@/lib/permissions';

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
  /** Fine-grained permission enforced in navigation filtering and route guards */
  permission?: Permission;
  /** Keyboard shortcut hint, e.g. "G then D" */
  shortcut?: string;
  /** Optional nested sub-items rendered as a collapsible group in the sidebar */
  children?: NavItem[];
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
          permission: 'routing:manage',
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
          permission: 'preventive:manage',
        },
        {
          label: 'QR Room Stickers',
          href: '/admin/qr-stickers',
          icon: QrCode,
          permission: 'assets:manage',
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
          permission: 'audit:view',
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
      permission: 'team:manage',
      shortcut: 'G then T',
    },
    {
      label: 'Preventive Care',
      href: '/department/preventive',
      icon: CalendarClock,
      permission: 'preventive:manage',
      shortcut: 'G then P',
    },
    {
      label: 'QR Room Stickers',
      href: '/department/qr-stickers',
      icon: QrCode,
      permission: 'assets:manage',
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
        {
          label: 'Saved Issues',
          href: '/student/saved-issues',
          icon: Bookmark,
          shortcut: 'G then S',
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

// ─── Union Studio Navigation (President CMS) ─────────────────────────────────

const unionStudioNavigation: PortalConfig = {
  logoIcon: ShieldCheck,
  logoText: 'Union Studio',
  settingsHref: '/union-studio',
  profileHref: '/union-studio',
  groups: [
      {
        label: 'Overview',
        items: [
          {
            label: 'Studio Overview',
            href: '/union-studio',
            icon: LayoutDashboard,
            exact: true,
            permission: 'union:cms',
            shortcut: 'G then O',
          },
        ],
      },
      {
        label: 'Public Pages',
        items: [
          {
            label: 'Home',
            href: '/union-studio/pages/home',
            icon: Home,
            permission: 'union:cms',
          },
          {
            label: 'Community',
            href: '/union-studio/pages/community',
            icon: Users,
            permission: 'union:cms',
            children: [
              {
                label: 'Clubs & Organizations',
                href: '/union-studio/pages/community/clubs',
                icon: Users,
                permission: 'union:cms',
              },
              {
                label: 'Academic & Innovation',
                href: '/union-studio/pages/community/academic',
                icon: GraduationCap,
                permission: 'union:cms',
              },
              {
                label: 'Culture, Arts & Sports',
                href: '/union-studio/pages/community/culture',
                icon: Sparkles,
                permission: 'union:cms',
              },
            ],
          },
          {
            label: 'Activities',
            href: '/union-studio/pages/activities',
            icon: CalendarClock,
            permission: 'union:cms',
          },
          {
            label: 'Student Services',
            href: '/union-studio/pages/services',
            icon: LifeBuoy,
            permission: 'union:cms',
            children: [
              {
                label: 'Report a Campus Issue',
                href: '/union-studio/pages/services/report-issue',
                icon: PlusCircle,
                permission: 'union:cms',
              },
              {
                label: 'Track Reported Concerns',
                href: '/union-studio/pages/services/track-concerns',
                icon: ClipboardList,
                permission: 'union:cms',
              },
              {
                label: 'Scholarships & Internships',
                href: '/union-studio/pages/services/scholarships',
                icon: GraduationCap,
                permission: 'union:cms',
              },
            ],
          },
          {
            label: 'News',
            href: '/union-studio/pages/news',
            icon: Megaphone,
            permission: 'union:cms',
          },
          {
            label: 'About',
            href: '/union-studio/pages/about',
            icon: Info,
            permission: 'union:cms',
          },
        ],
      },
      {
        label: 'Content & Media',
        items: [
          {
            label: 'Pages & Photos',
            href: '/union-studio/pages',
            icon: FileText,
            exact: true,
            permission: 'union:cms',
            shortcut: 'G then P',
          },
          {
            label: 'Newsroom Dispatch',
            href: '/union-studio/news',
            icon: Megaphone,
            permission: 'union:cms',
            shortcut: 'G then N',
          },
          {
            label: 'Activities & Gallery',
            href: '/union-studio/activities',
            icon: CalendarClock,
            permission: 'union:cms',
            shortcut: 'G then A',
          },
        ],
      },
    {
      label: 'Community & Inbox',
      items: [
        {
          label: 'Clubs & Proposals',
          href: '/union-studio/clubs',
          icon: Users,
          permission: 'union:cms',
          shortcut: 'G then C',
        },
        {
          label: 'Leadership Roster',
          href: '/union-studio/leadership',
          icon: ShieldCheck,
          permission: 'union:cms',
          shortcut: 'G then L',
        },
        {
          label: 'Scholarships & Inbox',
          href: '/union-studio/opportunities',
          icon: GraduationCap,
          permission: 'union:cms',
          shortcut: 'G then S',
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

function filterNavItemsByPermissions(
  items: NavItem[],
  role: Role,
  options?: { isManager?: boolean },
): NavItem[] {
  return items
    .filter(
      (item) =>
        !item.permission ||
        hasPermission(role, item.permission, { isManager: options?.isManager }),
    )
    .map((item) =>
      item.children
        ? {
            ...item,
            children: filterNavItemsByPermissions(item.children, role, options),
          }
        : item,
    )
    .filter((item) => !item.children || item.children.length > 0);
}

function filterConfigByPermissions(
  config: PortalConfig,
  role: Role,
  options?: { isManager?: boolean }
): PortalConfig {
  return {
    ...config,
    groups: config.groups
      .map((group) => ({
        ...group,
        items: filterNavItemsByPermissions(group.items, role, options),
      }))
      .filter((group) => group.items.length > 0),
  };
}

export function getNavigationForRole(
  role: string | null | undefined,
  options?: { isManager?: boolean },
): PortalConfig {
  const normalizedRole = String(role ?? 'STUDENT').toUpperCase();

  switch (normalizedRole) {
    case 'ADMIN':
      return filterConfigByPermissions(adminNavigation, 'ADMIN', options);

    case 'UNION_PRESIDENT':
      return filterConfigByPermissions(unionStudioNavigation, 'UNION_PRESIDENT', options);

    case 'STAFF': {
      if (!options?.isManager) {
        return filterConfigByPermissions(staffNavigation, 'STAFF', options);
      }
      const managerConfig = injectManagerExtras(staffNavigation, staffManagerTeamGroup.items);
      const renamedConfig: PortalConfig = {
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
      return filterConfigByPermissions(renamedConfig, 'STAFF', options);
    }

    default:
      return filterConfigByPermissions(studentNavigation, 'STUDENT', options);
  }
}

export const PORTAL_HOME_BY_ROLE: Record<Role, string> = {
  ADMIN: '/admin/dashboard',
  STAFF: '/department/dashboard',
  STUDENT: '/student/dashboard',
  UNION_PRESIDENT: '/union-studio',
};

/**
 * Returns the portal role required for `/admin/*`, `/department/*`, `/student/*`, or `/union-studio/*`.
 */
export function getRequiredRoleForPortalPath(pathname: string): Role | null {
  if (isRouteActive(pathname, '/admin')) return 'ADMIN';
  if (isRouteActive(pathname, '/union-studio')) return 'UNION_PRESIDENT';
  if (isRouteActive(pathname, '/department')) return 'STAFF';
  if (isRouteActive(pathname, '/student')) return 'STUDENT';
  return null;
}

/**
 * Resolves the fine-grained `Permission` required for a given route path
 * using the navigation configs as the single source of truth.
 */
export function getRequiredPermissionForRoute(pathname: string): Permission | null {
  const topLevelItems: NavItem[] = [
    ...adminNavigation.groups.flatMap((g) => g.items),
    ...unionStudioNavigation.groups.flatMap((g) => g.items),
    ...staffNavigation.groups.flatMap((g) => g.items),
    ...staffManagerTeamGroup.items,
    ...studentNavigation.groups.flatMap((g) => g.items),
  ];
  const allItems: NavItem[] = topLevelItems.flatMap((item) =>
    item.children ? [...item.children, item] : [item],
  );

  // Match more specific routes before broader ones (e.g. /department/qr-stickers vs /department/qr-stickers/preview)
  for (const item of allItems) {
    if (!item.permission) continue;
    const useExact =
      item.exact || item.href === '/department/qr-stickers';
    if (isRouteActive(pathname, item.href, useExact)) {
      return item.permission;
    }
  }

  return null;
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
