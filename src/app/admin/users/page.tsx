'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Loader2, Check, AlertCircle, Edit2, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Topbar from '@/components/layout/topbar';
import { PageHeader, PageHeaderHeading, PageHeaderDescription } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { LoadingState } from '@/components/ui/feedback/loading-state';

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
  const router = useRouter();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<'STUDENT' | 'STAFF' | 'ADMIN'>('STUDENT');
  const [editDeptId, setEditDeptId] = useState<string>('');
  const [editIsManager, setEditIsManager] = useState<boolean>(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const t = localStorage.getItem('token');
    if (!t) {
      router.push('/login');
    } else {
      setToken(t);
    }
  }, [router]);

  const { data: users = [], isLoading: isUsersLoading } = useQuery<User[]>({
    queryKey: ['admin-users-list'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch users');
      return res.json();
    },
    enabled: !!token,
  });

  const { data: departments = [], isLoading: isDeptsLoading } = useQuery<Department[]>({
    queryKey: ['admin-depts-dropdown'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/departments', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch departments');
      const allDepts: Department[] = await res.json();
      return allDepts.filter((dept) => dept.isOperational);
    },
    enabled: !!token,
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({ userId, role, departmentId, isManager }: { userId: string; role: string; departmentId: string | null; isManager: boolean }) => {
      const res = await fetchWithAuth(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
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
      setSuccessMsg('User scope updated successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message || 'Failed to update user');
      setTimeout(() => setErrorMsg(''), 5000);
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

  if (!token) return null;

  const isLoading = isUsersLoading || isDeptsLoading;

  return (
    <div className="min-h-screen bg-background">
      <Topbar title="Users" subtitle="Audit roles and assign operational departments to staff members." />
      <div className="mx-auto max-w-7xl p-6 lg:p-8 space-y-8">
        <PageHeader>
          <div>
            <PageHeaderHeading>Platform Users</PageHeaderHeading>
            <PageHeaderDescription>Manage security roles and structural department access controls.</PageHeaderDescription>
          </div>
        </PageHeader>

        {successMsg && (
          <div className="p-4 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-lg text-[13px] font-semibold flex items-center gap-2 shadow-sm">
            <Check className="w-4 h-4" /> {successMsg}
          </div>
        )}

        {errorMsg && (
          <div className="p-4 bg-destructive/10 text-destructive border border-destructive/20 rounded-lg text-[13px] font-semibold flex items-center gap-2 shadow-sm">
            <AlertCircle className="w-4 h-4" /> {errorMsg}
          </div>
        )}

        <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="p-6">
              <LoadingState message="Loading platform users..." />
            </div>
          ) : users.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={ShieldAlert}
                title="No users found"
                description="No users are currently registered on the platform."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[700px]">
                <thead className="bg-secondary/30">
                  <tr className="border-b border-border">
                    <th className="px-4 py-3 font-semibold text-foreground text-[12px] uppercase tracking-wider">Name</th>
                    <th className="px-4 py-3 font-semibold text-foreground text-[12px] uppercase tracking-wider">Email</th>
                    <th className="px-4 py-3 font-semibold text-foreground text-[12px] uppercase tracking-wider">Role</th>
                    <th className="px-4 py-3 font-semibold text-foreground text-[12px] uppercase tracking-wider">Department</th>
                    <th className="px-4 py-3 font-semibold text-foreground text-[12px] uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {users.map((user) => {
                    const isEditing = editingUserId === user.id;
                    const isPending = updateUserMutation.isPending && updateUserMutation.variables?.userId === user.id;

                    return (
                      <tr key={user.id} className="hover:bg-secondary/10 transition-colors">
                        <td className="p-4 font-semibold text-foreground">{user.name}</td>
                        <td className="p-4 text-muted-foreground">{user.email}</td>
                        <td className="p-4">
                          {isEditing ? (
                            <select
                              value={editRole}
                              onChange={(e) => setEditRole(e.target.value as User['role'])}
                              className="h-8 rounded-lg border border-input bg-card px-2 text-[12px] focus:outline-none focus:ring-1 focus:ring-ring"
                            >
                              <option value="STUDENT">Student</option>
                              <option value="STAFF">Staff</option>
                              <option value="ADMIN">Admin</option>
                            </select>
                          ) : (
                            <span className={`px-2 py-0.5 rounded text-[11px] font-bold tracking-wide ${
                              user.role === 'ADMIN'
                                ? 'bg-red-500/10 text-red-600 border border-red-500/20'
                                : user.role === 'STAFF'
                                  ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                                  : 'bg-blue-500/10 text-blue-600 border border-blue-500/20'
                            }`}>
                              {user.role}
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          {isEditing ? (
                            <div className="flex flex-col gap-2">
                              <select
                                value={editDeptId}
                                disabled={editRole !== 'STAFF'}
                                onChange={(e) => setEditDeptId(e.target.value)}
                                className="h-8 rounded-lg border border-input bg-card px-2 text-[12px] focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
                              >
                                <option value="">-- No Department --</option>
                                {departments.map((dept) => (
                                  <option key={dept.id} value={dept.id}>
                                    {dept.name}
                                  </option>
                                ))}
                              </select>
                              {editRole === 'STAFF' && (
                                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground mt-1 cursor-pointer">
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
                            <span className="text-muted-foreground font-medium">
                              {user.department?.name || '-'}
                              {user.role === 'STAFF' && user.isManager && (
                                <span className="ml-1 text-[11px] font-bold text-amber-600 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                                  Manager
                                </span>
                              )}
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-right">
                          {isEditing ? (
                            <div className="flex gap-2 justify-end">
                              <Button
                                size="sm"
                                disabled={isPending}
                                onClick={() => handleSave(user.id)}
                                className="h-8 font-semibold text-[11px] px-3 bg-emerald-600 hover:bg-emerald-700 text-white"
                              >
                                {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Save'}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setEditingUserId(null)}
                                className="h-8 text-[11px] px-3"
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => startEditing(user)}
                              className="h-8 text-[11px] font-semibold flex items-center gap-1 ml-auto"
                            >
                              <Edit2 className="w-3 h-3" /> Edit
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
    </div>
    </div>
  );
}
