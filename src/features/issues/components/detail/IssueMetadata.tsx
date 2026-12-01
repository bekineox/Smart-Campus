import { useEffect, useState } from 'react';
import { Building2, Clock, ExternalLink, Loader2, MapPin, Star, User, Users } from 'lucide-react';
import { cn, formatRelativeTime } from '@/lib/utils';
import { getSlaInfo } from '@/features/issues/utils/sla';
import {
  buildGoogleMapsUrl,
  isValidCoordinatePair,
} from '@/features/issues/utils/campus-map';
import type { StaffWorkloadMember } from '@/features/departments/utils/staff-workload';
import { Button } from '@/components/ui/button';
import { TechnicianPicker } from '../TechnicianPicker';
import type { IssueDetailData, IssueDetailPermissions } from './types';

function formatCategory(category: string) {
  return category.replaceAll('_', ' ').toLowerCase();
}

function formatDateTime(dateString: string) {
  return new Date(dateString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function IssueDescriptionCard({
  issue,
}: {
  issue: Pick<IssueDetailData, 'description' | 'status' | 'rating' | 'resolutionFeedback'>;
}) {
  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-xs space-y-4">
      <h2 className="text-[14px] font-semibold text-foreground">Description</h2>

      <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-foreground/90">
        {issue.description}
      </p>

      {issue.status === 'RESOLVED' && (issue.rating || issue.resolutionFeedback) && (
        <div className="rounded-md border border-border bg-secondary/25 p-3.5 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Student Resolution Feedback
            </span>
            {issue.rating ? (
              <span
                className="flex gap-0.5 text-amber-500"
                aria-label={`${issue.rating} out of 5 stars`}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className="h-3.5 w-3.5"
                    fill={issue.rating! >= star ? 'currentColor' : 'none'}
                  />
                ))}
              </span>
            ) : null}
          </div>
          {issue.resolutionFeedback ? (
            <p className="text-[13px] italic leading-relaxed text-foreground">
              &ldquo;{issue.resolutionFeedback}&rdquo;
            </p>
          ) : (
            <p className="text-[12px] italic text-muted-foreground">
              No written feedback provided.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

interface IssueMetadataProps {
  issue: Pick<
    IssueDetailData,
    | 'category'
    | 'status'
    | 'priority'
    | 'latitude'
    | 'longitude'
    | 'author'
    | 'assignedDepartment'
    | 'assignedDepartmentId'
    | 'assignedStaff'
    | 'assignedStaffId'
    | 'helpers'
    | 'affectedStudentsCount'
    | 'impactLevel'
    | 'createdAt'
    | 'updatedAt'
    | 'slaTargets'
  >;
  permissions: Pick<IssueDetailPermissions, 'canAssignStaff' | 'canAssignDepartment'>;
  departments?: Array<{ id: string; name: string }>;
  staffMembers?: StaffWorkloadMember[];
  isAssigningDepartment?: boolean;
  routeDepartmentError?: string | null;
  isAssigningStaff?: boolean;
  onAssignDepartment?: (departmentId: string) => void;
  onAssignStaff?: (staffId: string) => void;
  onAssignCrew?: (leadStaffId: string | null, helperStaffIds: string[]) => void;
}

const SLA_TEXT_COLOR: Record<ReturnType<typeof getSlaInfo>['state'], string> = {
  overdue: 'text-rose-700',
  'due-soon': 'text-amber-700',
  'on-track': 'text-foreground',
  verification: 'text-primary',
  resolved: 'text-muted-foreground',
  rejected: 'text-muted-foreground',
};

export function IssueMetadata({
  issue,
  permissions,
  departments = [],
  staffMembers = [],
  isAssigningDepartment = false,
  routeDepartmentError = null,
  isAssigningStaff = false,
  onAssignDepartment,
  onAssignStaff,
  onAssignCrew,
}: IssueMetadataProps) {
  const currentDeptId = issue.assignedDepartmentId ?? issue.assignedDepartment?.id ?? '';
  const [selectedDeptId, setSelectedDeptId] = useState(currentDeptId);

  useEffect(() => {
    setSelectedDeptId(currentDeptId);
  }, [currentDeptId]);

  const sla = getSlaInfo(
    {
      status: issue.status,
      priority: issue.priority,
      createdAt: issue.createdAt,
      updatedAt: issue.updatedAt,
    },
    issue.slaTargets
  );

  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-xs space-y-3">
      <div className="border-b border-border/60 pb-2">
        <h2 className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
          Details
        </h2>
      </div>

      <dl className="divide-y divide-border/50 text-[13px]">
        <div className="flex items-start justify-between gap-3 py-2.5 first:pt-0">
          <dt className="text-[12px] font-medium text-muted-foreground">SLA Target</dt>
          <dd className="text-right">
            <p className={cn('inline-flex items-center gap-1 text-[12px] font-semibold', SLA_TEXT_COLOR[sla.state])}>
              <Clock className="h-3.5 w-3.5 shrink-0" />
              {sla.statusText}
            </p>
            <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
              Due {sla.dueLabel}
            </p>
          </dd>
        </div>

        <div className="py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[12px] font-medium text-muted-foreground">Department</dt>
            {!permissions.canAssignDepartment && (
              <dd className="flex max-w-[190px] items-center gap-1.5 truncate font-medium text-foreground">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{issue.assignedDepartment?.name ?? 'Unassigned'}</span>
              </dd>
            )}
          </div>

          {permissions.canAssignDepartment && (
            <dd className="flex items-center gap-2">
              <select
                aria-label="Select department"
                value={selectedDeptId}
                onChange={(e) => setSelectedDeptId(e.target.value)}
                disabled={isAssigningDepartment}
                className="h-8 flex-1 rounded-md border border-input bg-background px-2.5 text-[12.5px] font-medium text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-ring"
              >
                <option value="">Unassigned</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={selectedDeptId === currentDeptId || isAssigningDepartment}
                onClick={() => onAssignDepartment?.(selectedDeptId)}
                className="h-8 shrink-0 px-2.5 text-[12px]"
              >
                {isAssigningDepartment ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Save'}
              </Button>
            </dd>
          )}
          {routeDepartmentError && (
            <p role="alert" className="text-[11.5px] font-medium text-destructive">
              {routeDepartmentError}
            </p>
          )}
        </div>

        <div className="py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[12px] font-medium text-muted-foreground">Lead &amp; Crew</dt>
            {!permissions.canAssignStaff && (
              <dd className="text-right">
                <div className="flex max-w-[190px] items-center justify-end gap-1.5 truncate font-medium text-foreground">
                  <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate">{issue.assignedStaff?.name ?? 'Unassigned'}</span>
                </div>
                {issue.helpers && issue.helpers.length > 0 && (
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    +{issue.helpers.length} assisting: {issue.helpers.map((h) => h.user.name).join(', ')}
                  </p>
                )}
              </dd>
            )}
          </div>

          {permissions.canAssignStaff && (
            <dd>
              {onAssignCrew ? (
                <TechnicianPicker
                  staffMembers={staffMembers}
                  leadStaffId={issue.assignedStaff?.id ?? issue.assignedStaffId}
                  helperStaffIds={(issue.helpers ?? []).map((h) => h.userId)}
                  isAssigning={isAssigningStaff}
                  onSaveAssignment={onAssignCrew}
                />
              ) : (
                <div className="relative">
                  <select
                    aria-label="Assign staff member"
                    className="h-8 w-full rounded-md border border-input bg-background px-2.5 text-[12.5px] font-medium text-foreground outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring"
                    value={issue.assignedStaff?.id || ''}
                    onChange={(e) => onAssignStaff?.(e.target.value)}
                    disabled={isAssigningStaff}
                  >
                    <option value="">Unassigned</option>
                    {staffMembers.map((staff) => (
                      <option key={staff.id} value={staff.id}>
                        {staff.name || staff.email}
                        {staff.isManager ? ' (Manager)' : ''}
                      </option>
                    ))}
                  </select>
                  {isAssigningStaff && (
                    <Loader2 className="absolute right-7 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-muted-foreground" />
                  )}
                </div>
              )}
            </dd>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="text-[12px] font-medium text-muted-foreground">Category</dt>
          <dd className="font-medium capitalize text-foreground">
            {formatCategory(issue.category)}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="text-[12px] font-medium text-muted-foreground">Reporter</dt>
          <dd className="flex max-w-[190px] items-center gap-1.5 truncate font-medium text-foreground">
            <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{issue.author?.name ?? 'Student'}</span>
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="text-[12px] font-medium text-muted-foreground">Students Affected</dt>
          <dd className="inline-flex items-center gap-1.5 font-semibold tabular-nums text-foreground">
            <Users className="h-3.5 w-3.5 text-muted-foreground" />
            {issue.affectedStudentsCount}
          </dd>
        </div>

        {isValidCoordinatePair(issue.latitude, issue.longitude) && (
          <div className="flex items-start justify-between gap-3 py-2.5">
            <dt className="text-[12px] font-medium text-muted-foreground">GPS Pin</dt>
            <dd className="text-right">
              <p className="inline-flex items-center gap-1 text-[12px] font-medium tabular-nums text-foreground">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                {Number(issue.latitude).toFixed(5)}, {Number(issue.longitude).toFixed(5)}
              </p>
              <div>
                <a
                  href={buildGoogleMapsUrl(issue.latitude!, issue.longitude!)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-primary hover:underline"
                >
                  Open map <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </dd>
          </div>
        )}

        <div className="flex items-start justify-between gap-3 pt-2.5">
          <dt className="text-[12px] font-medium text-muted-foreground">Timestamps</dt>
          <dd className="text-right text-[11.5px] tabular-nums text-muted-foreground">
            <p>Created {formatDateTime(issue.createdAt)}</p>
            <p className="mt-0.5">Updated {formatRelativeTime(issue.updatedAt)}</p>
          </dd>
        </div>
      </dl>
    </section>
  );
}
