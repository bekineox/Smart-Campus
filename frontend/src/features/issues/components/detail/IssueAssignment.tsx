'use client';

import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { IssueDetailPermissions } from './types';

interface IssueAssignmentProps {
  permissions: Pick<IssueDetailPermissions, 'canAssignDepartment'>;
  currentDepartmentId?: string | null;
  departments?: Array<{ id: string; name: string }>;
  isAssigningDepartment?: boolean;
  onAssignDepartment?: (departmentId: string) => void;
}

export function IssueAssignment({
  permissions,
  currentDepartmentId,
  departments = [],
  isAssigningDepartment = false,
  onAssignDepartment,
}: IssueAssignmentProps) {
  const [selectedDeptId, setSelectedDeptId] = useState(currentDepartmentId ?? '');

  useEffect(() => {
    setSelectedDeptId(currentDepartmentId ?? '');
  }, [currentDepartmentId]);

  if (!permissions.canAssignDepartment) {
    return null;
  }

  return (
    <Card className="shadow-xs">
      <CardContent className="space-y-3.5 p-5">
        <div>
          <h2 className="text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">
            Route Department
          </h2>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Assign or re-route this ticket to an operational department.
          </p>
        </div>

        <div className="space-y-2.5">
          <select
            aria-label="Select department"
            value={selectedDeptId}
            onChange={(e) => setSelectedDeptId(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-[12.5px] font-medium focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="">-- Unassigned --</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>

          <Button
            size="sm"
            disabled={selectedDeptId === (currentDepartmentId ?? '') || isAssigningDepartment}
            onClick={() => onAssignDepartment?.(selectedDeptId)}
            className="w-full text-[12.5px] font-semibold"
          >
            {isAssigningDepartment ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
            Save Routing
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
