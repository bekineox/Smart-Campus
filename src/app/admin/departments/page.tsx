'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Building2, Plus, Loader2, Check, AlertCircle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader, PageHeaderHeading, PageHeaderDescription } from '@/components/layout/page-header';
import Topbar from '@/components/layout/topbar';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { LoadingState } from '@/components/ui/feedback/loading-state';

type Department = {
  id: string;
  name: string;
};

export default function DepartmentsAdminPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [newDeptName, setNewDeptName] = useState('');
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

  const { data: departments = [], isLoading } = useQuery<Department[]>({
    queryKey: ['admin-departments-list'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/departments', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch departments');
      const allDepts = await res.json();
      return allDepts.filter((dept: any) => dept.isOperational);
    },
    enabled: !!token,
  });

  const createDeptMutation = useMutation({
    mutationFn: async (name: string) => {
      const res = await fetchWithAuth('/api/users/departments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to create department');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-departments-list'] });
      setNewDeptName('');
      setSuccessMsg('Department created successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message || 'Failed to create department');
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const deleteDeptMutation = useMutation({
    mutationFn: async (deptId: string) => {
      const res = await fetchWithAuth(`/api/users/departments/${deptId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to delete department');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-departments-list'] });
      setSuccessMsg('Department deleted successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message || 'Failed to delete department');
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const handleCreateDept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    createDeptMutation.mutate(newDeptName.trim());
  };

  const handleDeleteDept = (id: string) => {
    if (window.confirm('Are you sure you want to delete this department?')) {
      deleteDeptMutation.mutate(id);
    }
  };

  if (!token) return null;

  return (
    <div className="min-h-screen bg-background">
      <Topbar title="Departments" subtitle="Manage campus departments and oversight teams." />
      <div className="mx-auto max-w-7xl p-6 lg:p-8 space-y-8">
        <PageHeader>
          <div>
            <PageHeaderHeading>Departments</PageHeaderHeading>
            <PageHeaderDescription>Manage campus departments and oversight teams.</PageHeaderDescription>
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left column - Department list */}
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
              <div className="px-6 py-5 border-b border-border">
                <h3 className="text-lg font-semibold text-foreground tracking-tight">Registered Departments</h3>
                <p className="text-sm text-muted-foreground mt-1">A list of departments responding to campus service reports.</p>
              </div>
              {isLoading ? (
                <div className="p-6">
                  <LoadingState message="Loading departments..." />
                </div>
              ) : departments.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={Building2}
                    title="No departments found"
                    description="No departments are registered yet."
                  />
                </div>
              ) : (
                <div className="divide-y divide-border/50">
                  {departments.map((dept) => (
                    <div key={dept.id} className="flex items-center justify-between p-4 hover:bg-secondary/20 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center text-primary">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <span className="font-semibold text-sm">{dept.name}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[12px] text-muted-foreground font-mono mr-2">ID: {dept.id.slice(0, 8).toUpperCase()}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteDept(dept.id)}
                          disabled={deleteDeptMutation.isPending}
                          className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="w-4.5 h-4.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right column - Create new department */}
          <div>
            <div className="rounded-lg border border-border bg-card shadow-sm sticky top-8 p-6">
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-foreground tracking-tight">Add Department</h3>
                <p className="text-sm text-muted-foreground mt-1">Register a new operation team in the platform.</p>
              </div>
              <form onSubmit={handleCreateDept} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="deptName" className="text-[13px] font-medium">
                    Department Name
                  </Label>
                  <Input
                    id="deptName"
                    value={newDeptName}
                    onChange={(e) => setNewDeptName(e.target.value)}
                    placeholder="e.g., IT Support, Facilities"
                    required
                    className="h-9 text-[13px]"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={createDeptMutation.isPending || !newDeptName.trim()}
                  className="w-full h-9 font-medium text-[13px] flex items-center justify-center gap-1.5 shadow-sm"
                >
                  {createDeptMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  Create Department
                </Button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
