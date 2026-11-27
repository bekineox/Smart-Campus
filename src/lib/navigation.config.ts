/**
 * Navigation Configuration — Single source of truth for sidebar navigation.
 *
 * This configuration drives the sidebar rendering for all roles.
 * Navigation is defined as data, rendered generically — never hardcoded JSX.
 *
 * Each NavItem supports:
 *  - `permission`  — future RBAC gating (items.filter(i => hasPermission(i.permission)))
 *  - `shortcut`    — future keyboard shortcut hints (e.g. "G then D")
 *  - `exact`       — use exact pathname match instead of prefix match
 *
 * @see https://github.com/your-org/smart-campus — Architecture Decision Record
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
  CheckCircle2,
  ClipboardList,
  Bell,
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
  /** Keyboard shortcut hint, e.g. "G then D" (future — not wired yet) */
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
          label: 'Departments',
          href: '/admin/departments',
          icon: Building2,
          permission: 'departments:manage',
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
      label: 'Department',
      items: [
        {
          label: 'Dashboard',
          href: '/department/dashboard',
          icon: LayoutDashboard,
          exact: true,
          shortcut: 'G then D',
        },
        {
          label: 'Assigned Issues',
          href: '/department/assigned-issues',
          icon: CheckCircle2,
          permission: 'issues:view-assigned',
          shortcut: 'G then I',
        },
        {
          label: 'Analytics',
          href: '/department/analytics',
          icon: BarChart3,
          permission: 'analytics:view',
          shortcut: 'G then A',
        },
      ],
    },
  ],
};

/** Items only visible to department managers */
const staffManagerExtras: NavItem[] = [
  {
    label: 'All Issues',
    href: '/department/issues',
    icon: ClipboardList,
    permission: 'issues:view-all',
  },
];

// ─── Student Navigation ──────────────────────────────────────────────────────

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
 * Returns the full navigation configuration for a given role.
 *
 * For Staff with `isManager: true`, injects the "All Issues" item
 * after "Assigned Issues" in the Department group.
 */
/**
 * Injects manager-specific items into a staff navigation configuration.
 *
 * It looks for the 'Department' group and inserts `staffManagerExtras`
 * immediately after the 'Assigned Issues' item (or at the end if not found).
 * Exported specifically to allow unit testing of this injection logic.
 */
export function injectManagerExtras(baseConfig: PortalConfig, extras: NavItem[]): PortalConfig {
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
      return injectManagerExtras(staffNavigation, staffManagerExtras);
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
