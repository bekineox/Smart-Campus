'use client';

import { fetchWithAuth } from '@/lib/api';
import { useAuthToken, getUserIdFromToken } from '@/lib/use-auth-token';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { subscribeCategoriesUpdated } from '@/features/issues/utils/categories';
import {
  Ban,
  CheckCircle2,
  Edit2,
  Loader2,
  LogOut,
  Search,
  ShieldAlert,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
} from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { TableSkeleton } from '@/components/ui/feedback/loading-state';
import { useToast } from '@/components/providers/toast-provider';
import {
  OnboardUserModal,
  type OnboardUserPayload,
} from '@/features/users/components/OnboardUserModal';
import { getAvailabilityLabel } from '@/features/departments/utils/staff-workload';
import type { StaffAvailability } from '@/shared';

type User = {
  id: string;
  name: string;
  email: string;
  role: 'STUDENT' | 'STAFF' | 'ADMIN';
  departmentId?: string | null;
  department?: { name: string } | null;
  isManager: boolean;
  isActive: boolean;
  availability?: StaffAvailability;
  specialty?: string | null;
  _count?: {
    refreshTokens?: number;
  };
  createdAt: string;
};

type Department = {
  id: string;
  name: string;
  isOperational: boolean;
};

type RoleFilter = 'ALL' | 'STUDENT' | 'STAFF' | 'ADMIN' | 'SUSPENDED';

export default function UsersAdminPage() {
  const queryClient = useQueryClient();
  const token = useAuthToken();
  const currentUserId = useMemo(() => getUserIdFromToken(token), [token]);
  const toast = useToast();

  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editName, setEditName] = useState<string>('');
  const [editEmail, setEditEmail] = useState<string>('');
  const [editNewPassword, setEditNewPassword] = useState<string>('');
  const [editRole, setEditRole] = useState<'STUDENT' | 'STAFF' | 'ADMIN'>('STUDENT');
  const [editDeptId, setEditDeptId] = useState<string>('');
  const [editIsManager, setEditIsManager] = useState<boolean>(false);
  const [editSpecialty, setEditSpecialty] = useState<string>('');
  const [editAvailability, setEditAvailability] = useState<StaffAvailability>('AVAILABLE');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const USERS_PAGE_SIZE = 25;

  const [onboardOpen, setOnboardOpen] = useState(false);
  const [onboardError, setOnboardError] = useState<string | null>(null);
  const [pendingSuspendUser, setPendingSuspendUser] = useState<User | null>(null);
  const [pendingRevokeUser, setPendingRevokeUser] = useState<User | null>(null);
  const [pendingDeleteUser, setPendingDeleteUser] = useState<User | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const initialSearch = params.get('search') || params.get('userId') || '';
    if (initialSearch) {
      setSearchQuery(initialSearch);
    }
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [roleFilter, searchQuery]);

  type UsersPagedPayload = {
    data: User[];
    meta: { total: number; page: number; limit: number; totalPages: number };
    counts: Record<RoleFilter, number>;
  };

  const { data: usersPage, isLoading: isUsersLoading } = useQuery<UsersPagedPayload>({
    queryKey: ['admin-users-list', currentPage, roleFilter, searchQuery],
    queryFn: async () => {
      const qs = new URLSearchParams({
        page: String(currentPage),
        limit: String(USERS_PAGE_SIZE),
      });
      if (roleFilter === 'SUSPENDED') {
        qs.set('status', 'SUSPENDED');
      } else if (roleFilter !== 'ALL') {
        qs.set('role', roleFilter);
      }
      if (searchQuery.trim()) {
        qs.set('search', searchQuery.trim());
      }
      const res = await fetchWithAuth(`/api/users?${qs.toString()}`, {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to fetch users');
      const payload = await res.json();
      if (Array.isArray(payload)) {
        return {
          data: payload as User[],
          meta: {
            total: payload.length,
            page: 1,
            limit: USERS_PAGE_SIZE,
            totalPages: 1,
          },
          counts: {
            ALL: payload.length,
            STUDENT: payload.filter((u: User) => u.role === 'STUDENT').length,
            STAFF: payload.filter((u: User) => u.role === 'STAFF').length,
            ADMIN: payload.filter((u: User) => u.role === 'ADMIN').length,
            SUSPENDED: payload.filter((u: User) => u.isActive === false).length,
          },
        };
      }
      return payload as UsersPagedPayload;
    },
    placeholderData: keepPreviousData,
  });

  const users = useMemo(() => usersPage?.data ?? [], [usersPage]);

  const { data: departments = [], isLoading: isDeptsLoading } = useQuery<Department[]>({
    queryKey: ['admin-depts-dropdown'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/departments', { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch departments');
      const allDepts: Department[] = await res.json();
      return allDepts.filter((dept) => dept.isOperational);
    },
  });

  useEffect(() => {
    return subscribeCategoriesUpdated(() => {
      queryClient.invalidateQueries({ queryKey: ['admin-depts-dropdown'] });
      queryClient.invalidateQueries({ queryKey: ['admin-departments-list'] });
    });
  }, [queryClient]);

  type UserUpdateResponse = User & {
    cleanupSummary?: {
      unassignedIssuesCount: number;
      unassignedHelpersCount: number;
      unassignedSchedulesCount: number;
    };
  };

  const updateUserMutation = useMutation({
    mutationFn: async ({
      userId,
      name,
      email,
      newPassword,
      role,
      departmentId,
      isManager,
      specialty,
      availability,
      isActive,
    }: {
      userId: string;
      name?: string;
      email?: string;
      newPassword?: string;
      role?: string;
      departmentId?: string | null;
      isManager?: boolean;
      specialty?: string | null;
      availability?: StaffAvailability;
      isActive?: boolean;
    }) => {
      const hasScopeUpdates =
        name !== undefined ||
        email !== undefined ||
        newPassword !== undefined ||
        role !== undefined ||
        departmentId !== undefined ||
        isManager !== undefined ||
        specialty !== undefined ||
        isActive !== undefined;

      let updatedUser: UserUpdateResponse | null = null;
      if (hasScopeUpdates) {
        const res = await fetchWithAuth(`/api/users/${userId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            ...(name !== undefined ? { name } : {}),
            ...(email !== undefined ? { email } : {}),
            ...(newPassword ? { newPassword } : {}),
            ...(role !== undefined ? { role } : {}),
            ...(departmentId !== undefined ? { departmentId } : {}),
            ...(isManager !== undefined ? { isManager } : {}),
            ...(specialty !== undefined ? { specialty } : {}),
            ...(isActive !== undefined ? { isActive } : {}),
          }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.message || 'Failed to update user');
        }
        updatedUser = (await res.json()) as UserUpdateResponse;
      }

      if (availability !== undefined && role === 'STAFF') {
        const availRes = await fetchWithAuth(`/api/users/department-staff/${userId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ availability }),
        });
        if (!availRes.ok) {
          const err = await availRes.json().catch(() => ({}));
          throw new Error(err.message || 'Failed to update technician availability');
        }
        const availJson = await availRes.json();
        updatedUser = updatedUser
          ? { ...updatedUser, availability: availJson.availability }
          : (availJson as UserUpdateResponse);
      }

      return updatedUser as UserUpdateResponse;
    },
    onSuccess: (updated, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-users-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-departments-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-depts-dropdown'] });
      queryClient.invalidateQueries({ queryKey: ['admin-department-workload'] });
      queryClient.invalidateQueries({ queryKey: ['department-staff'] });
      queryClient.invalidateQueries({ queryKey: ['preventive-overview'] });
      setEditingUserId(null);
      setEditNewPassword('');
      setPendingSuspendUser(null);

      const cleanup = updated?.cleanupSummary;
      const cleanupTotal =
        (cleanup?.unassignedIssuesCount ?? 0) +
        (cleanup?.unassignedHelpersCount ?? 0) +
        (cleanup?.unassignedSchedulesCount ?? 0);
      const cleanupNote =
        cleanupTotal > 0
          ? ` Cleared ${cleanup!.unassignedIssuesCount} ticket(s), ${cleanup!.unassignedHelpersCount} crew assignment(s), and ${cleanup!.unassignedSchedulesCount} preventive schedule(s).`
          : '';

      if (variables.isActive === false) {
        toast.success(`Account suspended and active sessions revoked.${cleanupNote}`);
      } else if (variables.isActive === true) {
        toast.success('Account reactivated.');
      } else if (variables.newPassword) {
        toast.success(`User updated and temporary password assigned.${cleanupNote}`);
      } else {
        toast.success(`User details, role, and scope updated.${cleanupNote}`);
      }
    },
    onError: (err: Error) => {
      setPendingSuspendUser(null);
      toast.error(err.message || 'Failed to update user');
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const res = await fetchWithAuth(`/api/users/${userId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to delete user');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-departments-list'] });
      setPendingDeleteUser(null);
      toast.success('User account deleted permanently.');
    },
    onError: (err: Error) => {
      setPendingDeleteUser(null);
      toast.error(err.message || 'Failed to delete user');
    },
  });

  const createUserMutation = useMutation({
    mutationFn: async (payload: OnboardUserPayload) => {
      setOnboardError(null);
      const res = await fetchWithAuth('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to create account');
      }
      return res.json();
    },
    onSuccess: (created: User) => {
      queryClient.invalidateQueries({ queryKey: ['admin-users-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-departments-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-depts-dropdown'] });
      setOnboardOpen(false);
      toast.success(`Onboarded ${created.name} (${created.role}).`);
    },
    onError: (err: Error) => setOnboardError(err.message),
  });

  const revokeSessionsMutation = useMutation({
    mutationFn: async (userId: string) => {
      const res = await fetchWithAuth(`/api/users/${userId}/revoke-sessions`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to revoke user sessions');
      }
      return res.json() as Promise<{ revokedSessions: number; tokenVersion: number }>;
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-users-list'] });
      setPendingRevokeUser(null);
      toast.success(`Forced logout complete (${res.revokedSessions} refresh session(s) revoked).`);
    },
    onError: (err: Error) => {
      setPendingRevokeUser(null);
      toast.error(err.message);
    },
  });

  const startEditing = (user: User) => {
    setEditingUserId(user.id);
    setEditName(user.name);
    setEditEmail(user.email);
    setEditNewPassword('');
    setEditRole(user.role);
    setEditDeptId(user.departmentId || '');
    setEditIsManager(user.isManager || false);
    setEditSpecialty(user.specialty || '');
    setEditAvailability(user.availability || 'AVAILABLE');
  };

  const handleSave = (user: User) => {
    updateUserMutation.mutate({
      userId: user.id,
      ...(editName.trim() !== user.name ? { name: editName.trim() } : {}),
      ...(editEmail.trim().toLowerCase() !== user.email.toLowerCase()
        ? { email: editEmail.trim() }
        : {}),
      ...(editNewPassword ? { newPassword: editNewPassword } : {}),
      role: editRole,
      departmentId: editRole === 'STAFF' && editDeptId ? editDeptId : null,
      isManager: editRole === 'STAFF' ? editIsManager : false,
      specialty: editRole === 'STAFF' ? editSpecialty.trim() || null : null,
      availability:
        editRole === 'STAFF' && editAvailability !== (user.availability || 'AVAILABLE')
          ? editAvailability
          : undefined,
    });
  };

  const isLoading = isUsersLoading || isDeptsLoading;

  const roleCounts = useMemo(
    () =>
      usersPage?.counts ?? {
        ALL: users.length,
        STUDENT: users.filter((u) => u.role === 'STUDENT').length,
        STAFF: users.filter((u) => u.role === 'STAFF').length,
        ADMIN: users.filter((u: User) => u.role === 'ADMIN').length,
        SUSPENDED: users.filter((u: User) => u.isActive === false).length,
      },
    [usersPage?.counts, users]
  );

  const filteredUsers = users;
  const usersMeta = usersPage?.meta ?? {
    total: users.length,
    page: currentPage,
    limit: USERS_PAGE_SIZE,
    totalPages: Math.max(1, Math.ceil(users.length / USERS_PAGE_SIZE)),
  };

  const filterTabs: Array<{ key: RoleFilter; label: string; count: number; alert?: boolean }> = [
    { key: 'ALL', label: 'All', count: roleCounts.ALL },
    { key: 'STUDENT', label: 'Students', count: roleCounts.STUDENT },
    { key: 'STAFF', label: 'Staff', count: roleCounts.STAFF },
    { key: 'ADMIN', label: 'Admins', count: roleCounts.ADMIN },
    {
      key: 'SUSPENDED',
      label: 'Suspended',
      count: roleCounts.SUSPENDED,
      alert: roleCounts.SUSPENDED > 0,
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <PageTopbar title="Platform Users" subtitle="User lifecycle, onboarding, and security controls" />
      <PageContainer className="space-y-6">
        <PageHeader variant="banner">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">
              Access Control &amp; Security
            </p>
            <PageHeaderHeading className="mt-1">Platform Users</PageHeaderHeading>
            <PageHeaderDescription>
              Onboard staff and managers, control department permissions, suspend accounts, and revoke active sessions.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setOnboardError(null);
                setOnboardOpen(true);
              }}
              className="h-9 gap-1.5"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Onboard User
            </Button>
          </PageHeaderActions>
        </PageHeader>

        {/* Search + Role Filter Pills */}
        {!isLoading && (roleCounts.ALL > 0 || searchQuery.trim().length > 0 || roleFilter !== 'ALL') && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border bg-card p-1 shadow-xs">
              {filterTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setRoleFilter(tab.key)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors',
                    roleFilter === tab.key
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'rounded px-1.5 py-0.5 text-[12px] font-semibold tabular-nums leading-none',
                      roleFilter === tab.key
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : tab.alert
                          ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                          : 'bg-secondary text-muted-foreground'
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, email, specialty..."
                aria-label="Search platform users"
                className="h-9 pl-8 text-[13px]"
              />
            </div>
          </div>
        )}

        {isLoading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : roleCounts.ALL === 0 && !searchQuery.trim() && roleFilter === 'ALL' ? (
          <EmptyState
            icon={ShieldAlert}
            title="No users found"
            description="No users are currently registered on the platform."
            action={
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setOnboardError(null);
                  setOnboardOpen(true);
                }}
              >
                <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                Onboard User
              </Button>
            }
          />
        ) : filteredUsers.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="No matching users"
            description="Try adjusting your role filter or search query."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setRoleFilter('ALL');
                }}
              >
                Clear Filters
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-lg border border-border bg-card shadow-[inset_0_1px_0_var(--specular-edge)]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="bg-muted/40">
                  <tr className="border-b border-border">
                    <th className="px-4 py-3 text-[12px] font-semibold uppercase tracking-wider text-secondary-foreground">
                      User &amp; Status
                    </th>
                    <th className="px-4 py-3 text-[12px] font-semibold uppercase tracking-wider text-secondary-foreground">
                      Email &amp; Sessions
                    </th>
                    <th className="px-4 py-3 text-[12px] font-semibold uppercase tracking-wider text-secondary-foreground">
                      Role
                    </th>
                    <th className="px-4 py-3 text-[12px] font-semibold uppercase tracking-wider text-secondary-foreground">
                      Department &amp; Specialty
                    </th>
                    <th className="px-4 py-3 text-right text-[12px] font-semibold uppercase tracking-wider text-secondary-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredUsers.map((user) => {
                    const isEditing = editingUserId === user.id;
                    const isSelf = currentUserId === user.id;
                    const isSuspended = user.isActive === false;
                    const sessionCount = user._count?.refreshTokens ?? 0;
                    const isPending =
                      updateUserMutation.isPending && updateUserMutation.variables?.userId === user.id;

                    return (
                      <tr
                        key={user.id}
                        className={cn(
                          'transition-colors hover:bg-[var(--surface-hover)]',
                          isSuspended && 'bg-rose-500/[0.03]'
                        )}
                      >
                        <td className="p-4">
                          {isEditing ? (
                            <Input
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              aria-label={`Full name for ${user.name}`}
                              placeholder="Full name"
                              maxLength={100}
                              className="h-8 w-44 text-[12px]"
                            />
                          ) : (
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-foreground">{user.name}</span>
                              {isSuspended ? (
                                <span className="rounded border border-rose-500/30 bg-rose-500/10 px-1.5 py-0.5 text-[12px] font-semibold text-rose-700 dark:text-rose-300">
                                  Suspended
                                </span>
                              ) : (
                                <span className="rounded border border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] px-1.5 py-0.5 text-[12px] font-semibold text-[var(--color-status-open-fg)] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                                  Active
                                </span>
                              )}
                              {isSelf && (
                                <span className="rounded-full bg-muted/40 px-2 py-0.5 text-[12px] font-semibold text-[var(--color-status-open-fg)] dark:bg-primary/15 dark:text-sky-300">
                                  You
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="p-4">
                          {isEditing ? (
                            <div className="space-y-1.5">
                              <Input
                                type="email"
                                value={editEmail}
                                onChange={(e) => setEditEmail(e.target.value)}
                                aria-label={`Email for ${user.name}`}
                                placeholder="Email address"
                                maxLength={160}
                                className="h-8 w-48 text-[12px]"
                              />
                              <Input
                                type="password"
                                value={editNewPassword}
                                onChange={(e) => setEditNewPassword(e.target.value)}
                                aria-label={`Temporary password for ${user.name}`}
                                placeholder="Reset password (8+ chars, optional)"
                                maxLength={100}
                                className="h-8 w-48 text-[12px]"
                              />
                              {editNewPassword.length > 0 && editNewPassword.length < 8 && (
                                <p className="text-[12px] font-medium text-destructive">
                                  Min 8 characters for password reset.
                                </p>
                              )}
                            </div>
                          ) : (
                            <>
                              <p className="text-muted-foreground">{user.email}</p>
                              <p className="mt-0.5 text-[12px] text-muted-foreground">
                                {sessionCount} active session{sessionCount === 1 ? '' : 's'}
                              </p>
                            </>
                          )}
                        </td>
                        <td className="p-4">
                          {isEditing ? (
                            <Select
                              value={editRole}
                              onValueChange={(value) =>
                                setEditRole((value as User['role']) ?? 'STUDENT')
                              }
                            >
                              <SelectTrigger className="h-8 w-32 bg-card text-[12px]" aria-label={`Role for ${user.name}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="STUDENT">Student</SelectItem>
                                <SelectItem value="STAFF">Staff</SelectItem>
                                <SelectItem value="ADMIN">Admin</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <span
                              className={`rounded border px-2 py-0.5 text-[12px] font-bold tracking-wide ${
                                user.role === 'ADMIN'
                                  ? 'border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                  : user.role === 'STAFF'
                                    ? 'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                    : 'border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] text-[var(--accent-signal-foreground)]'
                              }`}
                            >
                              {user.role}
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          {isEditing ? (
                            <div className="flex flex-col gap-2">
                              <Select
                                value={editDeptId || 'NONE'}
                                disabled={editRole !== 'STAFF'}
                                onValueChange={(value) =>
                                  setEditDeptId(value === 'NONE' || !value ? '' : value)
                                }
                              >
                                <SelectTrigger className="h-8 w-44 bg-card text-[12px]" aria-label={`Department for ${user.name}`}>
                                  <SelectValue placeholder="No Department" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="NONE">No Department</SelectItem>
                                  {departments.map((dept) => (
                                    <SelectItem key={dept.id} value={dept.id}>
                                      {dept.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              {editRole === 'STAFF' && !editDeptId && (
                                <p className="text-[12px] font-medium text-amber-700 dark:text-amber-300">
                                  Select an operational department to save Staff role.
                                </p>
                              )}
                              {editRole === 'STAFF' && (
                                <>
                                  <Select
                                    value={editAvailability}
                                    onValueChange={(value) =>
                                      setEditAvailability((value as StaffAvailability) ?? 'AVAILABLE')
                                    }
                                  >
                                    <SelectTrigger className="h-8 w-44 bg-card text-[12px]" aria-label={`Availability for ${user.name}`}>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="AVAILABLE">Available</SelectItem>
                                      <SelectItem value="ON_SITE">On Site</SelectItem>
                                      <SelectItem value="OFF_DUTY">Off Shift</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <Input
                                    placeholder="Specialty (optional)"
                                    value={editSpecialty}
                                    maxLength={80}
                                    onChange={(e) => setEditSpecialty(e.target.value)}
                                    className="h-8 w-44 text-[12px]"
                                  />
                                  <label className="mt-0.5 flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold text-foreground">
                                    <input
                                      type="checkbox"
                                      checked={editIsManager}
                                      onChange={(e) => setEditIsManager(e.target.checked)}
                                      className="rounded border-input text-primary focus:ring-ring"
                                    />
                                    <span>Department Manager</span>
                                  </label>
                                </>
                              )}
                            </div>
                          ) : (
                            <div className="space-y-1">
                              <span className="font-medium text-muted-foreground">
                                {user.department?.name || '—'}
                                {user.role === 'STAFF' && user.isManager && (
                                  <span className="ml-1.5 rounded border border-amber-500/20 bg-amber-500/10 px-1.5 py-0.5 text-[12px] font-bold text-amber-700 dark:text-amber-300">
                                    Manager
                                  </span>
                                )}
                              </span>
                              {user.role === 'STAFF' && (
                                <p className="text-[12px] text-muted-foreground">
                                  Shift: {getAvailabilityLabel(user.availability)}
                                  {user.specialty ? ` · ${user.specialty}` : ''}
                                </p>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="p-4 text-right whitespace-nowrap">
                          {isEditing ? (
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                disabled={
                                  isPending ||
                                  editName.trim().length < 2 ||
                                  !editEmail.includes('@') ||
                                  (editRole === 'STAFF' && !editDeptId) ||
                                  (editNewPassword.length > 0 && editNewPassword.length < 8)
                                }
                                onClick={() => handleSave(user)}
                                className="h-8 px-3 text-[12px] font-semibold"
                              >
                                {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Save'}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setEditingUserId(null);
                                  setEditNewPassword('');
                                }}
                                className="h-8 px-3 text-[12px]"
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => startEditing(user)}
                                className="h-8 gap-1 px-2.5 text-[12px] font-semibold"
                              >
                                <Edit2 className="h-3 w-3" />
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={revokeSessionsMutation.isPending}
                                onClick={() => setPendingRevokeUser(user)}
                                title="Force sign out across all devices"
                                className="h-8 gap-1 px-2.5 text-[12px] font-semibold"
                              >
                                <LogOut className="h-3 w-3" />
                                Force Logout
                              </Button>
                              {isSuspended ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={isPending}
                                  onClick={() =>
                                    updateUserMutation.mutate({ userId: user.id, isActive: true })
                                  }
                                  className="h-8 gap-1 border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] px-2.5 text-[12px] font-semibold text-[var(--color-status-open-fg)] hover:bg-[var(--surface-hover)] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                                >
                                  <CheckCircle2 className="h-3 w-3" />
                                  Reactivate
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={isSelf || isPending}
                                  onClick={() => setPendingSuspendUser(user)}
                                  title={
                                    isSelf
                                      ? 'You cannot suspend your own account'
                                      : 'Suspend account access'
                                  }
                                  className="h-8 gap-1 border-rose-500/30 bg-rose-500/5 px-2.5 text-[12px] font-semibold text-rose-700 hover:bg-rose-500/15 dark:text-rose-300"
                                >
                                  <Ban className="h-3 w-3" />
                                  Suspend
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isSelf || deleteUserMutation.isPending}
                                onClick={() => setPendingDeleteUser(user)}
                                title={
                                  isSelf
                                    ? 'You cannot delete your own account'
                                    : 'Delete user permanently'
                                }
                                aria-label={`Delete ${user.name}`}
                                className="h-8 px-2 text-muted-foreground hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </div>
            <PaginationBar
              page={usersMeta.page}
              totalPages={Math.max(1, usersMeta.totalPages)}
              totalItems={usersMeta.total}
              pageSize={USERS_PAGE_SIZE}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </PageContainer>

      <OnboardUserModal
        open={onboardOpen}
        departments={departments}
        isSubmitting={createUserMutation.isPending}
        errorMessage={onboardError}
        onClose={() => setOnboardOpen(false)}
        onSubmit={(payload) => createUserMutation.mutate(payload)}
      />

      <ConfirmDialog
        open={Boolean(pendingSuspendUser)}
        onOpenChange={(open) => {
          if (!open) setPendingSuspendUser(null);
        }}
        title={`Suspend ${pendingSuspendUser?.name ?? 'user'}?`}
        description="This immediately blocks login, refresh tokens, and API access while preserving all historical tickets, comments, and audit logs."
        confirmLabel="Suspend Account"
        variant="destructive"
        isPending={updateUserMutation.isPending}
        onConfirm={() => {
          if (pendingSuspendUser) {
            updateUserMutation.mutate({ userId: pendingSuspendUser.id, isActive: false });
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingRevokeUser)}
        onOpenChange={(open) => {
          if (!open) setPendingRevokeUser(null);
        }}
        title={`Force logout ${pendingRevokeUser?.name ?? 'user'}?`}
        description="All active refresh tokens will be revoked and existing JWT access tokens will be invalidated immediately."
        confirmLabel="Force Logout"
        variant="destructive"
        isPending={revokeSessionsMutation.isPending}
        onConfirm={() => {
          if (pendingRevokeUser) {
            revokeSessionsMutation.mutate(pendingRevokeUser.id);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteUser)}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteUser(null);
        }}
        title={`Delete ${pendingDeleteUser?.name ?? 'user'} permanently?`}
        description="Accounts with reported campus issues cannot be deleted and must be suspended instead. Clean accounts without reported history will be removed permanently."
        confirmLabel="Delete User"
        variant="destructive"
        isPending={deleteUserMutation.isPending}
        onConfirm={() => {
          if (pendingDeleteUser) {
            deleteUserMutation.mutate(pendingDeleteUser.id);
          }
        }}
      />
    </div>
  );
}
