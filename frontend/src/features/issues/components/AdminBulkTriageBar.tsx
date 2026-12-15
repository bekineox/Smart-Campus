'use client';

import React, { useState } from 'react';
import { Building2, CheckCircle2, CheckSquare, Flag, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export interface TriageDepartmentOption {
  id: string;
  name: string;
  isOperational?: boolean;
}

export type TriagePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type TriageStatus =
  | 'REPORTED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'VERIFICATION'
  | 'RESOLVED'
  | 'REJECTED';

const UNASSIGN_VALUE = '__UNASSIGN__';

const PRIORITY_OPTIONS: Array<{ value: TriagePriority; label: string }> = [
  { value: 'CRITICAL', label: 'Critical (4h SLA)' },
  { value: 'HIGH', label: 'High (24h SLA)' },
  { value: 'MEDIUM', label: 'Medium (72h SLA)' },
  { value: 'LOW', label: 'Low (7d SLA)' },
];

const STATUS_OPTIONS: Array<{ value: TriageStatus; label: string }> = [
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'VERIFICATION', label: 'Verification' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'REPORTED', label: 'Reported (Unassign)' },
];

interface AdminBulkTriageBarProps {
  selectedCount: number;
  departments: TriageDepartmentOption[];
  isSubmitting?: boolean;
  onBulkRoute: (departmentId: string) => void | Promise<void>;
  onBulkUnassign?: () => void | Promise<void>;
  onBulkPriority: (priority: TriagePriority) => void | Promise<void>;
  onBulkStatus?: (status: TriageStatus) => void | Promise<void>;
  onClearSelection: () => void;
}

/**
 * Shared bulk triage action bar for Admin issue queues (/admin/issues and /admin/assignments).
 * Lets Admins route/unassign multiple tickets, update priority, or update lifecycle status at once.
 */
export function AdminBulkTriageBar({
  selectedCount,
  departments,
  isSubmitting = false,
  onBulkRoute,
  onBulkUnassign,
  onBulkPriority,
  onBulkStatus,
  onClearSelection,
}: AdminBulkTriageBarProps) {
  const [targetDepartmentId, setTargetDepartmentId] = useState('');
  const [targetPriority, setTargetPriority] = useState<TriagePriority>('HIGH');
  const [targetStatus, setTargetStatus] = useState<TriageStatus>('IN_PROGRESS');

  if (selectedCount <= 0) {
    return null;
  }

  const operationalDepartments = departments.filter((dept) => dept.isOperational !== false);

  return (
    <div
      role="region"
      aria-label="Bulk triage actions"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/[0.04] px-4 py-3 shadow-xs"
    >
      <div className="flex items-center gap-2.5">
        <Badge className="gap-1.5 bg-primary text-primary-foreground">
          <CheckSquare className="h-3.5 w-3.5" />
          {selectedCount} selected
        </Badge>
        <span className="text-xs text-muted-foreground">
          Apply bulk routing, priority, or status updates
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-1.5">
          <select
            aria-label="Bulk route department"
            value={targetDepartmentId}
            onChange={(e) => setTargetDepartmentId(e.target.value)}
            disabled={isSubmitting}
            className="h-9 rounded-md border border-input bg-background px-2.5 text-xs font-medium text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            <option value="">Select department...</option>
            {onBulkUnassign && (
              <option value={UNASSIGN_VALUE}>Unassign (Hold for Triage)</option>
            )}
            {operationalDepartments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
          <Button
            type="button"
            size="sm"
            variant="default"
            disabled={isSubmitting || !targetDepartmentId}
            onClick={() => {
              if (targetDepartmentId === UNASSIGN_VALUE) {
                void onBulkUnassign?.();
              } else if (targetDepartmentId) {
                void onBulkRoute(targetDepartmentId);
              }
            }}
            className="h-9 gap-1.5"
          >
            {isSubmitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Building2 className="h-3.5 w-3.5" />
            )}
            {targetDepartmentId === UNASSIGN_VALUE ? 'Unassign Selected' : 'Route Selected'}
          </Button>
        </div>

        <div className="h-5 w-px bg-border hidden sm:block" />

        <div className="flex items-center gap-1.5">
          <select
            aria-label="Bulk priority"
            value={targetPriority}
            onChange={(e) => setTargetPriority(e.target.value as TriagePriority)}
            disabled={isSubmitting}
            className="h-9 rounded-md border border-input bg-background px-2.5 text-xs font-medium text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            {PRIORITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => void onBulkPriority(targetPriority)}
            className="h-9 gap-1.5 bg-background"
          >
            {isSubmitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Flag className="h-3.5 w-3.5" />
            )}
            Set Priority
          </Button>
        </div>

        {onBulkStatus && (
          <>
            <div className="h-5 w-px bg-border hidden sm:block" />
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Bulk status"
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value as TriageStatus)}
                disabled={isSubmitting}
                className="h-9 rounded-md border border-input bg-background px-2.5 text-xs font-medium text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => void onBulkStatus(targetStatus)}
                className="h-9 gap-1.5 bg-background"
              >
                {isSubmitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                Set Status
              </Button>
            </div>
          </>
        )}

        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={isSubmitting}
          onClick={onClearSelection}
          className="h-9 gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
          Clear
        </Button>
      </div>
    </div>
  );
}
