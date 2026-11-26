'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Loader2, Edit2, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader, PageHeaderHeading, PageHeaderDescription } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { TableSkeleton } from '@/components/ui/feedback/loading-state';
import { useToast } from '@/components/providers/toast-provider';

type User = {
  id: string;
  name: string;
  email: string;
  role: 'STUDENT' | 'STAFF' | 'ADMIN';
  departmentId?: string | null;
  department?: { name: string } | null;
  isManager: boolean;
  createdAt: string;
};

type Department = {
  id: string;
  name: string;
  isOperational: boolean;
};

export default function UsersAdminPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<'STUDENT' | 'STAFF' | 'ADMIN'>('STUDENT');
  const [editDeptId, setEditDeptId] = useState<string>('');
  const [editIsManager, setEditIsManager] = useState<boolean>(false);

  const { data: users = [], isLoading: isUsersLoading } = useQuery<User[]>({
    queryKey: ['admin-users-list'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/users', {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to fetch users');
      return res.json();
    },
  });

  const { data: departments = [], isLoading: isDeptsLoading } = useQuery<Department[]>({
    queryKey: ['admin-depts-dropdown'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/departments', {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to fetch departments');
      const allDepts: Department[] = await res.json();
      return allDepts.filter((dept) => dept.isOperational);
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({
      userId,
      role,
      departmentId,
      isManager,
    }: {
      userId: string;
      role: string;
      departmentId: string | null;
      isManager: boolean;
    }) => {
      const res = await fetchWithAuth(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ role, departmentId, isManager }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to update user scope');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users-list'] });
      setEditingUserId(null);
      toast.success('User role and department scope updated.');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to update user');
    },
  });

  const startEditing = (user: User) => {
    setEditingUserId(user.id);
    setEditRole(user.role);
    setEditDeptId(user.departmentId || '');
    setEditIsManager(user.isManager || false);
  };

  const handleSave = (userId: string) => {
    updateUserMutation.mutate({
      userId,
      role: editRole,
      departmentId: editRole === 'STAFF' && editDeptId ? editDeptId : null,
      isManager: editRole === 'STAFF' ? editIsManager : false,
    });
  };

  const isLoading = isUsersLoading || isDeptsLoading;

  return (
    <div className="min-h-screen bg-background">
      <Topbar />
      <PageContainer>
        <PageHeader>
          <div>
            <PageHeaderHeading>Platform Users</PageHeaderHeading>
            <PageHeaderDescription>
              Manage security roles and structural department access controls.
            </PageHeaderDescription>
          </div>
        </PageHeader>

        {isLoading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : users.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="No users found"
            description="No users are currently registered on the platform."
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-secondary/40">
                  <tr className="border-b border-border">
                    <th className="px-4 py-3 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Name
                    </th>
                    <th className="px-4 py-3 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Email
                    </th>
                    <th className="px-4 py-3 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Role
                    </th>
                    <th className="px-4 py-3 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Department
                    </th>
                    <th className="px-4 py-3 text-right text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {users.map((user) => {
                    const isEditing = editingUserId === user.id;
                    const isPending =
                      updateUserMutation.isPending && updateUserMutation.variables?.userId === user.id;

                    return (
                      <tr key={user.id} className="transition-colors hover:bg-secondary/25">
                        <td className="p-4 font-semibold text-foreground">{user.name}</td>
                        <td className="p-4 text-muted-foreground">{user.email}</td>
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
                              className={`rounded border px-2 py-0.5 text-[11px] font-bold tracking-wide ${
                                user.role === 'ADMIN'
                                  ? 'border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                  : user.role === 'STAFF'
                                    ? 'border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                    : 'border-primary/20 bg-primary/10 text-primary'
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
                              {editRole === 'STAFF' && (
                                <label className="mt-1 flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-foreground">
                                  <input
                                    type="checkbox"
                                    checked={editIsManager}
                                    onChange={(e) => setEditIsManager(e.target.checked)}
                                    className="rounded border-input text-primary focus:ring-ring"
                                  />
                                  <span>Department Manager</span>
                                </label>
                              )}
                            </div>
                          ) : (
                            <span className="font-medium text-muted-foreground">
                              {user.department?.name || '—'}
                              {user.role === 'STAFF' && user.isManager && (
                                <span className="ml-1.5 rounded border border-amber-500/20 bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                                  Manager
                                </span>
                              )}
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-right">
                          {isEditing ? (
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                disabled={isPending}
                                onClick={() => handleSave(user.id)}
                                className="h-8 px-3 text-[11px] font-semibold"
                              >
                                {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Save'}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setEditingUserId(null)}
                                className="h-8 px-3 text-[11px]"
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => startEditing(user)}
                              className="ml-auto flex h-8 items-center gap-1 text-[11px] font-semibold"
                            >
                              <Edit2 className="h-3 w-3" /> Edit
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </PageContainer>
    </div>
  );
}
