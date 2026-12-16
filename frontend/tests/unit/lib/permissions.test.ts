import { describe, it, expect } from 'vitest';
import { hasPermission } from '@/lib/permissions';
import { getRequiredPermissionForRoute } from '@/lib/navigation.config';

describe('permissions & route RBAC', () => {
  it('grants admin explicit fine-grained permissions', () => {
    expect(hasPermission('ADMIN', 'manage')).toBe(true);
    expect(hasPermission('ADMIN', 'users:manage')).toBe(true);
    expect(hasPermission('ADMIN', 'routing:manage')).toBe(true);
    expect(hasPermission('ADMIN', 'sla:manage')).toBe(true);
    expect(hasPermission('ADMIN', 'audit:view')).toBe(true);
  });

  it('enforces manager-scoped permissions for STAFF without leaking admin-only permissions', () => {
    expect(hasPermission('STAFF', 'preventive:manage', { isManager: false })).toBe(false);
    expect(hasPermission('STAFF', 'preventive:manage', { isManager: true })).toBe(true);
    expect(hasPermission('STAFF', 'assets:manage', { isManager: true })).toBe(true);
    expect(hasPermission('STAFF', 'team:manage', { isManager: true })).toBe(true);
    expect(hasPermission('STAFF', 'users:manage', { isManager: true })).toBe(false);
    expect(hasPermission('STUDENT', 'issues:create')).toBe(true);
    expect(hasPermission('STUDENT', 'routing:manage')).toBe(false);
  });

  it('scopes UNION_PRESIDENT strictly to union:cms without admin announcements privileges', () => {
    expect(hasPermission('UNION_PRESIDENT', 'union:cms')).toBe(true);
    expect(hasPermission('UNION_PRESIDENT', 'announcements:manage')).toBe(false);
    expect(hasPermission('UNION_PRESIDENT', 'manage')).toBe(false);
    expect(hasPermission('UNION_PRESIDENT', 'issues:view-all')).toBe(false);
  });

  it('resolves route-level permissions from navigation configuration', () => {
    expect(getRequiredPermissionForRoute('/admin/users')).toBe('users:manage');
    expect(getRequiredPermissionForRoute('/admin/assignments')).toBe('routing:manage');
    expect(getRequiredPermissionForRoute('/admin/audit-logs')).toBe('audit:view');
    expect(getRequiredPermissionForRoute('/department/preventive')).toBe('preventive:manage');
    expect(getRequiredPermissionForRoute('/department/qr-stickers/preview')).toBeNull();
  });
});
