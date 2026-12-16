import { describe, it, expect } from 'vitest';
import {
  isRouteActive,
  getNavigationForRole,
  injectManagerExtras,
  isStaffManagerOnlyRoute,
  type PortalConfig,
  type NavItem,
} from '@/lib/navigation.config';
import { LayoutDashboard } from 'lucide-react';

describe('navigation.config', () => {
  describe('isRouteActive', () => {
    it('matches exactly when exact is true', () => {
      expect(isRouteActive('/admin/dashboard', '/admin/dashboard', true)).toBe(true);
      expect(isRouteActive('/admin/dashboard/metrics', '/admin/dashboard', true)).toBe(false);
      expect(isRouteActive('/admin/dashboards', '/admin/dashboard', true)).toBe(false);
    });

    it('matches exactly when exact is false/omitted', () => {
      expect(isRouteActive('/admin/users', '/admin/users')).toBe(true);
      expect(isRouteActive('/admin/users', '/admin/users', false)).toBe(true);
    });

    it('matches prefix routes with trailing slash when exact is false', () => {
      expect(isRouteActive('/admin/users/123', '/admin/users')).toBe(true);
      expect(isRouteActive('/admin/users/123/edit', '/admin/users')).toBe(true);
    });

    it('prevents false positive prefix matches', () => {
      expect(isRouteActive('/admin/users-settings', '/admin/users')).toBe(false);
      expect(isRouteActive('/admin/users_metrics', '/admin/users')).toBe(false);
    });
  });

  describe('getNavigationForRole', () => {
    it('returns student navigation for unrecognized roles or default', () => {
      const studentNav = getNavigationForRole('STUDENT');
      expect(studentNav.logoText).toBe('Student Portal');
      expect(studentNav.groups.map((g) => g.label)).toEqual([
        'Overview',
        'Reporting',
        'Campus',
        'Updates',
      ]);

      const unknownNav = getNavigationForRole('UNKNOWN');
      expect(unknownNav.logoText).toBe('Student Portal');

      const nullNav = getNavigationForRole(null);
      expect(nullNav.logoText).toBe('Student Portal');
    });

    it('returns admin navigation for ADMIN role', () => {
      const adminNav = getNavigationForRole('ADMIN');
      expect(adminNav.logoText).toBe('Admin Portal');
      expect(adminNav.groups[0].label).toBe('Overview');
    });

    it('returns standard staff navigation groups without manager Team group', () => {
      const staffNav = getNavigationForRole('STAFF');
      expect(staffNav.logoText).toBe('Staff Portal');
      expect(staffNav.groups.map((g) => g.label)).toEqual([
        'Overview',
        'Work Queue',
        'Insights',
        'Updates',
      ]);

      const teamGroup = staffNav.groups.find((g) => g.label === 'Team');
      expect(teamGroup).toBeUndefined();

      const insightsGroup = staffNav.groups.find((g) => g.label === 'Insights');
      expect(insightsGroup?.items.map((i) => i.label)).toEqual(['My Analytics']);
    });

    it('injects Team & Workload group for manager STAFF role', () => {
      const managerNav = getNavigationForRole('STAFF', { isManager: true });
      expect(managerNav.logoText).toBe('Staff Portal');
      expect(managerNav.groups.map((g) => g.label)).toEqual([
        'Overview',
        'Work Queue',
        'Team',
        'Insights',
        'Updates',
      ]);

      const teamGroup = managerNav.groups.find((g) => g.label === 'Team');
      expect(teamGroup?.items.map((i) => i.href)).toContain('/department/team');
      expect(teamGroup?.items.map((i) => i.href)).toContain('/department/preventive');
      expect(teamGroup?.items.map((i) => i.href)).toContain('/department/qr-stickers');

      const insightsGroup = managerNav.groups.find((g) => g.label === 'Insights');
      expect(insightsGroup?.items.map((i) => i.label)).toEqual(['Department Analytics']);
    });

    it('returns grouped Union Studio navigation for UNION_PRESIDENT role', () => {
      const unionNav = getNavigationForRole('UNION_PRESIDENT');
      expect(unionNav.logoText).toBe('Union Studio');
      expect(unionNav.groups.map((g) => g.label)).toEqual([
        'Overview',
        'Content & Media',
        'Community & Inbox',
      ]);
      expect(unionNav.groups.flatMap((g) => g.items).map((i) => i.href)).toEqual([
        '/union-studio',
        '/union-studio/pages',
        '/union-studio/news',
        '/union-studio/activities',
        '/union-studio/clubs',
        '/union-studio/leadership',
        '/union-studio/opportunities',
      ]);
    });
  });

  describe('injectManagerExtras logic coverage', () => {
    const dummyIcon = LayoutDashboard;
    const mockExtras: NavItem[] = [{ label: 'Extra', href: '/extra', icon: dummyIcon }];

    it('preserves groups that are not labeled "Department"', () => {
      const baseConfig: PortalConfig = {
        logoIcon: dummyIcon,
        logoText: 'Test Portal',
        settingsHref: '/settings',
        profileHref: '/profile',
        groups: [
          {
            label: 'Other Group',
            items: [{ label: 'Other Item', href: '/other', icon: dummyIcon }]
          }
        ]
      };

      const result = injectManagerExtras(baseConfig, mockExtras);
      expect(result.groups.length).toBe(1);
      expect(result.groups[0].label).toBe('Other Group');
      expect(result.groups[0].items.length).toBe(1);
      expect(result.groups[0].items[0].label).toBe('Other Item');
    });

    it('inserts extras at the end if "Assigned Issues" is not found in the Department group', () => {
      const baseConfig: PortalConfig = {
        logoIcon: dummyIcon,
        logoText: 'Test Portal',
        settingsHref: '/settings',
        profileHref: '/profile',
        groups: [
          {
            label: 'Department',
            items: [{ label: 'Dashboard', href: '/department/dashboard', icon: dummyIcon }]
          }
        ]
      };

      const result = injectManagerExtras(baseConfig, mockExtras);
      const items = result.groups[0].items;

      expect(items.length).toBe(2);
      expect(items[0].label).toBe('Dashboard');
      expect(items[1].label).toBe('Extra'); // Inserted at the end
    });
  });

  describe('isStaffManagerOnlyRoute', () => {
    it('flags manager-only department routes while allowing scanned QR preview for all technicians', () => {
      expect(isStaffManagerOnlyRoute('/department/team')).toBe(true);
      expect(isStaffManagerOnlyRoute('/department/preventive')).toBe(true);
      expect(isStaffManagerOnlyRoute('/department/qr-stickers')).toBe(true);
      expect(isStaffManagerOnlyRoute('/department/qr-stickers/preview')).toBe(false);
      expect(isStaffManagerOnlyRoute('/department/issues')).toBe(false);
      expect(isStaffManagerOnlyRoute('/department/dashboard')).toBe(false);
    });
  });
});
