'use client';

import { Building2, Mail, Phone } from 'lucide-react';

interface DepartmentInfoProps {
  assignedDepartment?: { name: string } | null;
  assignedStaff?: { name: string; email?: string } | null;
}

export function DepartmentInfo({ assignedDepartment, assignedStaff }: DepartmentInfoProps) {
  if (!assignedDepartment) {
    return null;
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-card">
      <div className="mb-4 flex items-center gap-2">
        <Building2 className="h-4 w-4 text-primary" />
        <h3 className="text-[16px] font-bold text-foreground">Department</h3>
      </div>
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Building2 className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[12px] text-muted-foreground">Department</p>
            <p className="text-[14px] font-semibold text-foreground">{assignedDepartment.name}</p>
          </div>
        </div>

        {assignedStaff && (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 text-[12px] font-bold">
              {assignedStaff.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-[12px] text-muted-foreground">Assigned Staff</p>
              <p className="text-[14px] font-semibold text-foreground">{assignedStaff.name}</p>
            </div>
          </div>
        )}

        {assignedStaff?.email ? (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
              <Mail className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[12px] text-muted-foreground">Contact</p>
              <p className="text-[14px] font-semibold text-foreground">{assignedStaff.email}</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
              <Phone className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[12px] text-muted-foreground">Contact Extension</p>
              <p className="text-[14px] font-semibold text-muted-foreground">Not available</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
