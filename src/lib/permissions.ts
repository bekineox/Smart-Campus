/**
 * Role-based permission checks.
 *
 * Coarse-grained capabilities per role. Per-resource rules (e.g. whether a
 * specific staff member may update a specific issue) live in
 * `@/features/issues/utils/issue-permissions`.
 */

export type Role = 'STUDENT' | 'STAFF' | 'ADMIN' | 'UNION_PRESIDENT';

export type Permission =
  | 'manage'
  | 'union:cms'
  | 'users:manage'
  | 'departments:manage'
  | 'announcements:manage'
  | 'routing:manage'
  | 'sla:manage'
  | 'preventive:manage'
  | 'assets:manage'
  | 'team:manage'
  | 'system:manage'
  | 'audit:view'
  | 'issues:view-all'
  | 'issues:view-assigned'
  | 'issues:view-own'
  | 'issues:create'
  | 'issues:update'
  | 'issues:assign'
  | 'issues:delete'
  | 'comments:create'
  | 'comments:delete-any'
  | 'upvotes:cast'
  | 'analytics:view';

const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  STUDENT: new Set<Permission>([
    'issues:view-own',
    'issues:create',
    'comments:create',
    'upvotes:cast',
  ]),
  UNION_PRESIDENT: new Set<Permission>([
    'union:cms',
    'announcements:manage',
  ]),
  STAFF: new Set<Permission>([
    'issues:view-assigned',
    'issues:update',
    'comments:create',
    'analytics:view',
  ]),
  ADMIN: new Set<Permission>([
    'manage',
    'union:cms',
    'users:manage',
    'departments:manage',
    'announcements:manage',
    'routing:manage',
    'sla:manage',
    'preventive:manage',
    'assets:manage',
    'team:manage',
    'system:manage',
    'audit:view',
    'issues:view-all',
    'issues:update',
    'issues:assign',
    'issues:delete',
    'comments:create',
    'comments:delete-any',
    'analytics:view',
  ]),
};

const MANAGER_STAFF_PERMISSIONS: ReadonlySet<Permission> = new Set<Permission>([
  'team:manage',
  'preventive:manage',
  'assets:manage',
  'issues:assign',
]);

export interface PermissionCheckOptions {
  isManager?: boolean;
}

/**
 * Check whether a role (and optional manager flag for STAFF) holds an explicit permission.
 */
export function hasPermission(
  role: Role | string | null | undefined,
  action: Permission | string,
  options?: PermissionCheckOptions
): boolean {
  if (!role) return false;

  const normalized = String(role).toUpperCase() as Role;
  const permissions = ROLE_PERMISSIONS[normalized];
  if (!permissions) return false;

  if (permissions.has(action as Permission)) {
    return true;
  }

  if (normalized === 'STAFF' && options?.isManager) {
    return MANAGER_STAFF_PERMISSIONS.has(action as Permission);
  }

  return false;
}

/** List the permissions explicitly granted to a role (plus manager scope if applicable). */
export function permissionsForRole(
  role: Role,
  options?: PermissionCheckOptions
): ReadonlySet<Permission> {
  const base = ROLE_PERMISSIONS[role];
  if (!base) return new Set<Permission>();
  if (role === 'STAFF' && options?.isManager) {
    return new Set<Permission>([...base, ...MANAGER_STAFF_PERMISSIONS]);
  }
  return base;
}
