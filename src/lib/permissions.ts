/**
 * Role-based permission checks.
 *
 * Coarse-grained capabilities per role. Per-resource rules (e.g. whether a
 * specific staff member may update a specific issue) live in
 * `@/features/issues/utils/issue-permissions`.
 */

export type Role = 'STUDENT' | 'STAFF' | 'ADMIN';

export type Permission =
  | 'manage'
  | 'users:manage'
  | 'departments:manage'
  | 'announcements:manage'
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
  STAFF: new Set<Permission>([
    'issues:view-assigned',
    'issues:update',
    'comments:create',
    'analytics:view',
  ]),
  // Administrators implicitly hold every permission, including 'manage'.
  ADMIN: new Set<Permission>(['manage']),
};

/**
 * Check whether a role holds a permission.
 *
 * Admins short-circuit to `true` for every action, keeping call sites
 * readable (`hasPermission(user.role, 'manage')` gates admin-only areas).
 */
export function hasPermission(role: Role | string | null | undefined, action: string): boolean {
  if (!role) return false;

  const normalized = String(role).toUpperCase() as Role;
  if (normalized === 'ADMIN') return true;

  const permissions = ROLE_PERMISSIONS[normalized];
  if (!permissions) return false;
  return permissions.has(action as Permission);
}

/** List the permissions explicitly granted to a role. */
export function permissionsForRole(role: Role): ReadonlySet<Permission> {
  return ROLE_PERMISSIONS[role] ?? new Set<Permission>();
}
