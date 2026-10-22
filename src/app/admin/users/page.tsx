'use client';

import { Check, AlertCircle } from 'lucide-react';
import Topbar from '@/components/layout/topbar';
import { PageHeader, PageHeaderHeading, PageHeaderDescription } from '@/components/layout/page-header';
import { useUsersAdmin } from '@/features/admin/hooks/use-users-admin';
import { UsersTable } from '@/features/admin/components/users-table';

export default function UsersAdminPage() {
  const {
    token,
    users,
    departments,
    isLoading,
    successMsg,
    errorMsg,
    editingUserId,
    editRole,
    setEditRole,
    editDeptId,
    setEditDeptId,
    editIsManager,
    setEditIsManager,
    isUpdating,
    updatingVariables,
    startEditing,
    handleSave,
    cancelEditing,
  } = useUsersAdmin();

  if (!token) return null;

  return (
    <div className="min-h-screen bg-background">
      <Topbar />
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
          <UsersTable
            isLoading={isLoading}
            users={users}
            departments={departments}
            editingUserId={editingUserId}
            editRole={editRole}
            setEditRole={setEditRole}
            editDeptId={editDeptId}
            setEditDeptId={setEditDeptId}
            editIsManager={editIsManager}
            setEditIsManager={setEditIsManager}
            isUpdating={isUpdating}
            updatingVariables={updatingVariables}
            startEditing={startEditing}
            handleSave={handleSave}
            cancelEditing={cancelEditing}
          />
        </div>
      </div>
    </div>
  );
}
