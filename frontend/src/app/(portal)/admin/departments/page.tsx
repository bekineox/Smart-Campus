'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import Link from 'next/link';
import { Archive, ArrowUpRight, Building2, Check, Loader2, Pencil, Plus, RotateCcw, Trash2, Users, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { PageHeader, PageHeaderHeading, PageHeaderDescription } from '@/components/layout/page-header';
import { PageContainer } from '@/components/layout/page-container';
import PageTopbar from '@/components/layout/page-topbar';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { TableSkeleton } from '@/components/ui/feedback/loading-state';
import { useToast } from '@/components/providers/toast-provider';
import { broadcastCategoriesUpdated } from '@/features/issues/utils/categories';

type Department = {
  id: string;
  name: string;
  isOperational: boolean;
  _count?: {
    staff: number;
    issues: number;
  };
};

export default function DepartmentsAdminPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [newDeptName, setNewDeptName] = useState('');
  const [statusFilter, setStatusFilter] = useState<'operational' | 'archived' | 'all'>('all');
  const [pendingDeleteDept, setPendingDeleteDept] = useState<Department | null>(null);
  const [pendingArchiveDept, setPendingArchiveDept] = useState<Department | null>(null);
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);
  const [editingDeptName, setEditingDeptName] = useState('');

  const invalidateDepartmentConsumers = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-departments-list'] });
    queryClient.invalidateQueries({ queryKey: ['issue-categories'] });
    queryClient.invalidateQueries({ queryKey: ['departments'] });
    queryClient.invalidateQueries({ queryKey: ['admin-depts-dropdown'] });
    queryClient.invalidateQueries({ queryKey: ['admin-routing-rules'] });
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
    broadcastCategoriesUpdated();
  };

  const { data: departments = [], isLoading } = useQuery<Department[]>({
    queryKey: ['admin-departments-list'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/departments', {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to fetch departments');
      return res.json();
    },
  });

  const operationalCount = departments.filter((d) => d.isOperational).length;
  const archivedCount = departments.length - operationalCount;
  const visibleDepartments = departments
    .filter((d) => {
      if (statusFilter === 'operational') return d.isOperational;
      if (statusFilter === 'archived') return !d.isOperational;
      return true;
    })
    .sort((a, b) => Number(b.isOperational) - Number(a.isOperational));

  const createDeptMutation = useMutation({
    mutationFn: async (name: string) => {
      const res = await fetchWithAuth('/api/users/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to create department');
      }
      return res.json();
    },
    onSuccess: (created: Department) => {
      invalidateDepartmentConsumers();
      setNewDeptName('');
      toast.success(`"${created.name}" created and synced globally to issue categories & routing.`);
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to create department');
    },
  });

  const updateDeptMutation = useMutation({
    mutationFn: async ({
      id,
      name,
      isOperational,
    }: {
      id: string;
      name?: string;
      isOperational?: boolean;
    }) => {
      const res = await fetchWithAuth(`/api/users/departments/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ...(name !== undefined ? { name } : {}),
          ...(isOperational !== undefined ? { isOperational } : {}),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to update department');
      }
      return res.json() as Promise<Department>;
    },
    onSuccess: (updated: Department, variables) => {
      invalidateDepartmentConsumers();
      setEditingDeptId(null);
      setEditingDeptName('');
      setPendingArchiveDept(null);
      if (variables.isOperational === false) {
        toast.success(`"${updated.name}" archived. Historical data is preserved.`);
      } else if (variables.isOperational === true) {
        toast.success(`"${updated.name}" reactivated for campus routing and staff assignment.`);
      } else {
        toast.success(`Department updated to "${updated.name}" across all portals.`);
      }
    },
    onError: (err: Error) => {
      setPendingArchiveDept(null);
      toast.error(err.message || 'Failed to update department');
    },
  });

  const deleteDeptMutation = useMutation({
    mutationFn: async (deptId: string) => {
      const res = await fetchWithAuth(`/api/users/departments/${deptId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to delete department');
      }
      return res.json();
    },
    onSuccess: () => {
      invalidateDepartmentConsumers();
      setPendingDeleteDept(null);
      toast.success('Department deleted and categories updated globally.');
    },
    onError: (err: Error) => {
      setPendingDeleteDept(null);
      toast.error(err.message || 'Failed to delete department');
    },
  });

  const handleCreateDept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    createDeptMutation.mutate(newDeptName.trim());
  };

  return (
    <div className="min-h-screen bg-background">
      <PageTopbar />
      <PageContainer className="space-y-6">
        <PageHeader variant="banner">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">
              Organization &amp; Routing
            </p>
            <PageHeaderHeading className="mt-1">Departments</PageHeaderHeading>
            <PageHeaderDescription>
              Manage operational campus teams, staff coverage, and active issue workloads.
            </PageHeaderDescription>
          </div>
        </PageHeader>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Left column - Department list */}
          <div className="space-y-4 lg:col-span-2">
            {isLoading ? (
              <TableSkeleton rows={4} columns={2} />
            ) : departments.length === 0 ? (
              <EmptyState
                icon={Building2}
                title="No departments found"
                description="No departments are registered yet."
                action={
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      const input = document.getElementById('deptName');
                      input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      input?.focus();
                    }}
                  >
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    Add Department
                  </Button>
                }
              />
            ) : (
              <div className="overflow-hidden rounded-lg border border-border bg-card shadow-[inset_0_1px_0_var(--specular-edge)]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-5">
                  <div>
                    <h2 className="text-lg font-semibold tracking-tight text-foreground">
                      Registered Departments
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Operational teams responding to campus service reports.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-secondary/35 p-1">
                    {(
                      [
                        { key: 'all', label: `All (${departments.length})` },
                        { key: 'operational', label: `Operational (${operationalCount})` },
                        { key: 'archived', label: `Archived (${archivedCount})` },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setStatusFilter(tab.key)}
                        className={cn(
                          'rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors',
                          statusFilter === tab.key
                            ? 'bg-primary text-primary-foreground shadow-2xs'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
                {visibleDepartments.length === 0 ? (
                  <p className="px-6 py-10 text-center text-sm text-muted-foreground">
                    No departments match the selected filter.
                  </p>
                ) : (
                <div className="divide-y divide-border/60">
                  {visibleDepartments.map((dept) => {
                    const staffCount = dept._count?.staff ?? 0;
                    const activeCount = dept._count?.issues ?? 0;
                    const isEditing = editingDeptId === dept.id;

                    return (
                      <div
                        key={dept.id}
                        className="flex flex-wrap items-center justify-between gap-3 p-4 transition-colors hover:bg-[var(--surface-hover)]"
                      >
                        {isEditing ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (!editingDeptName.trim()) return;
                              updateDeptMutation.mutate({
                                id: dept.id,
                                name: editingDeptName.trim(),
                              });
                            }}
                            className="flex flex-1 flex-wrap items-center gap-2"
                          >
                            <Input
                              value={editingDeptName}
                              onChange={(e) => setEditingDeptName(e.target.value)}
                              aria-label={`Rename ${dept.name}`}
                              className="h-8 max-w-xs text-[13px]"
                              autoFocus
                            />
                            <Button
                              type="submit"
                              size="sm"
                              disabled={updateDeptMutation.isPending || editingDeptName.trim().length < 2}
                              className="h-8 gap-1 px-2.5 text-[12px]"
                            >
                              {updateDeptMutation.isPending ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Check className="h-3.5 w-3.5" />
                              )}
                              Save
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setEditingDeptId(null);
                                setEditingDeptName('');
                              }}
                              className="h-8 gap-1 px-2 text-[12px]"
                            >
                              <X className="h-3.5 w-3.5" />
                              Cancel
                            </Button>
                          </form>
                        ) : (
                          <Link
                            href={`/admin/departments/${dept.id}`}
                            className="group flex min-w-0 flex-1 items-center gap-3"
                          >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] text-[var(--accent-signal-foreground)]">
                              <Building2 className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                                  {dept.name}
                                </span>
                                <span
                                  className={cn(
                                    'rounded-full border px-2 py-0.5 text-[12px] font-semibold',
                                    dept.isOperational
                                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                      : 'border-border bg-secondary text-muted-foreground'
                                  )}
                                >
                                  {dept.isOperational ? 'Operational' : 'Archived'}
                                </span>
                                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                              </div>
                              <div className="mt-0.5 flex items-center gap-3 text-[12px] tabular-nums text-muted-foreground">
                                <span className="inline-flex items-center gap-1">
                                  <Users className="h-3 w-3" aria-hidden="true" />
                                  {staffCount} staff
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className={activeCount > 0 ? 'font-medium text-foreground' : ''}>
                                  {activeCount} active {activeCount === 1 ? 'issue' : 'issues'}
                                </span>
                              </div>
                            </div>
                          </Link>
                        )}
                        {!isEditing && (
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/admin/departments/${dept.id}`}
                              className="rounded-lg border border-border bg-card px-2.5 py-1 text-[12px] font-medium text-foreground transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]"
                            >
                              View workload
                            </Link>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEditingDeptId(dept.id);
                                setEditingDeptName(dept.name);
                              }}
                              aria-label={`Edit ${dept.name}`}
                              className="h-8 w-8 text-muted-foreground hover:bg-[var(--surface-hover)] hover:text-foreground"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            {dept.isOperational ? (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setPendingArchiveDept(dept)}
                                disabled={updateDeptMutation.isPending}
                                title={`Archive ${dept.name}`}
                                aria-label={`Archive ${dept.name}`}
                                className="h-8 w-8 text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
                              >
                                <Archive className="h-3.5 w-3.5" />
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  updateDeptMutation.mutate({ id: dept.id, isOperational: true })
                                }
                                disabled={updateDeptMutation.isPending}
                                aria-label={`Reactivate ${dept.name}`}
                                className="h-8 gap-1 px-2.5 text-[12px] font-medium text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Reactivate
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setPendingDeleteDept(dept)}
                              disabled={deleteDeptMutation.isPending}
                              aria-label={`Delete ${dept.name}`}
                              className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                )}
              </div>
            )}
          </div>

          {/* Right column - Create new department */}
          <div>
            <div className="sticky top-20 rounded-lg border border-border bg-card p-6 shadow-[inset_0_1px_0_var(--specular-edge)]">
              <div className="mb-6">
                <h2 className="text-lg font-semibold tracking-tight text-foreground">Add Department</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Register a new operational team in the platform.
                </p>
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
                  className="flex h-9 w-full items-center justify-center gap-1.5 text-[13px] font-medium shadow-sm"
                >
                  {createDeptMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Create Department
                </Button>
              </form>
            </div>
          </div>
        </div>
      </PageContainer>

      <ConfirmDialog
        open={Boolean(pendingArchiveDept)}
        onOpenChange={(open) => {
          if (!open) setPendingArchiveDept(null);
        }}
        title="Archive Department?"
        description={
          pendingArchiveDept
            ? `Archiving "${pendingArchiveDept.name}" hides it from new routing rules and staff onboarding while preserving all historical tickets and analytics.`
            : ''
        }
        confirmLabel="Archive Department"
        isPending={updateDeptMutation.isPending}
        onConfirm={() => {
          if (pendingArchiveDept) {
            updateDeptMutation.mutate({
              id: pendingArchiveDept.id,
              isOperational: false,
            });
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteDept)}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteDept(null);
        }}
        title="Delete Department"
        description={
          pendingDeleteDept
            ? `Are you sure you want to delete "${pendingDeleteDept.name}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Department"
        isPending={deleteDeptMutation.isPending}
        onConfirm={() => {
          if (pendingDeleteDept) {
            deleteDeptMutation.mutate(pendingDeleteDept.id);
          }
        }}
      />
    </div>
  );
}
