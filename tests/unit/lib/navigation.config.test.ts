import { describe, it, expect } from 'vitest';
import { isRouteActive, getNavigationForRole } from '@/lib/navigation.config';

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
      // /admin/users-settings should not match /admin/users
      expect(isRouteActive('/admin/users-settings', '/admin/users')).toBe(false);
      expect(isRouteActive('/admin/users_metrics', '/admin/users')).toBe(false);
    });
  });

  describe('getNavigationForRole', () => {
    it('returns student navigation for unrecognized roles or default', () => {
      const studentNav = getNavigationForRole('STUDENT');
      expect(studentNav.logoText).toBe('Student Portal');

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

    it('returns standard staff navigation for STAFF without manager options', () => {
      const staffNav = getNavigationForRole('STAFF');
      expect(staffNav.logoText).toBe('Staff Portal');

      const departmentGroup = staffNav.groups.find(g => g.label === 'Department');
      expect(departmentGroup).toBeDefined();
      expect(departmentGroup?.items.map(i => i.label)).not.toContain('All Issues');
    });

    it('injects All Issues for manager STAFF role', () => {
      const managerNav = getNavigationForRole('STAFF', { isManager: true });
      expect(managerNav.logoText).toBe('Staff Portal');

      const departmentGroup = managerNav.groups.find(g => g.label === 'Department');
      expect(departmentGroup).toBeDefined();

      const items = departmentGroup?.items.map(i => i.label);
      expect(items).toContain('Assigned Issues');
      expect(items).toContain('All Issues');

      // Ensure All Issues comes immediately after Assigned Issues if possible
      const assignedIndex = items!.indexOf('Assigned Issues');
      const allIndex = items!.indexOf('All Issues');
      expect(allIndex).toBe(assignedIndex + 1);
    });
  });
});
