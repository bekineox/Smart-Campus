'use client';

import { Building2, Plus, Loader2, Check, AlertCircle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageHeader, PageHeaderHeading, PageHeaderDescription } from '@/components/layout/page-header';
import Topbar from '@/components/layout/topbar';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { LoadingState } from '@/components/ui/feedback/loading-state';
import { useDepartmentsAdmin } from '@/features/departments/hooks/use-departments-admin';

export default function DepartmentsAdminPage() {
  const {
    token,
    departments,
    isLoading,
    newDeptName,
    setNewDeptName,
    successMsg,
    errorMsg,
    handleCreateDept,
    handleDeleteDept,
    isCreating,
    isDeleting,
  } = useDepartmentsAdmin();

  if (!token) return null;

  return (
    <div className="min-h-screen bg-background">
      <Topbar />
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
                          disabled={isDeleting}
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
                  disabled={isCreating || !newDeptName.trim()}
                  className="w-full h-9 font-medium text-[13px] flex items-center justify-center gap-1.5 shadow-sm"
                >
                  {isCreating ? (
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
