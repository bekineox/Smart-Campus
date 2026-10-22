'use client';

import { ShieldAlert, Loader2, Check, AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAssignments } from '@/features/admin/assignments/hooks/useAssignments';
import { AssignmentCard } from '@/features/admin/assignments/components/assignment-card';

export default function AssignmentsPage() {
  const {
    token,
    departments,
    sortedIssues,
    isLoading,
    isFetching,
    successMsg,
    errorMsg,
    selectedDepts,
    assignMutation,
    handleDeptChange,
    handleAssign,
    refetchIssues,
  } = useAssignments();

  if (!token) return null;

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Assign Issues</h1>
          <p className="text-muted-foreground mt-1">Assign reported campus issues to specialized departments.</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetchIssues()}
          disabled={isFetching}
          className="flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} /> Reload
        </Button>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-lg text-[13px] font-semibold flex items-center gap-2">
          <Check className="w-4 h-4" /> {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-destructive/10 text-destructive border border-destructive/20 rounded-lg text-[13px] font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4" /> {errorMsg}
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 text-muted-foreground bg-card border rounded-xl">
          <Loader2 className="w-8 h-8 animate-spin mb-3 text-primary" />
          <p className="text-sm font-medium">Loading issue assignments...</p>
        </div>
      ) : sortedIssues.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center bg-card border rounded-xl">
          <ShieldAlert className="w-10 h-10 text-muted-foreground opacity-40 mb-3" />
          <h4 className="text-base font-semibold">No issues require assignment</h4>
          <p className="text-sm text-muted-foreground mt-1">All current campus issues are assigned or resolved.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedIssues.map((issue) => {
            const currentSelected = selectedDepts[issue.id] || issue.assignedDepartmentId || '';
            const isPendingMutation = assignMutation.isPending && assignMutation.variables?.issueId === issue.id;

            return (
              <AssignmentCard
                key={issue.id}
                issue={issue}
                departments={departments}
                selectedDept={currentSelected}
                isPending={isPendingMutation}
                onDeptChange={handleDeptChange}
                onAssign={handleAssign}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
