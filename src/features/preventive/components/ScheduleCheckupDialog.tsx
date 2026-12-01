'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarClock, Loader2, ShieldCheck, X } from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  formatTechnicianOptionLabel,
  type StaffWorkloadMember,
} from '@/features/departments/utils/staff-workload';
import { useIssueCategories } from '@/features/issues/hooks/use-issue-categories';
import type {
  ChronicFaultAlert,
  CreateSchedulePayload,
  PreventiveScheduleRecord,
} from '../types';

interface ScheduleCheckupDialogProps {
  open: boolean;
  alert: ChronicFaultAlert | null;
  editingSchedule?: PreventiveScheduleRecord | null;
  staffMembers?: StaffWorkloadMember[];
  departments?: Array<{ id: string; name: string }>;
  defaultDepartmentId?: string | null;
  isAdmin?: boolean;
  isSubmitting?: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onSubmit: (payload: CreateSchedulePayload) => void | Promise<unknown>;
}

const PRIORITIES: CreateSchedulePayload['priority'][] = [
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
];

const CADENCES = [
  { days: 7, label: 'Every 7 days (Weekly)' },
  { days: 14, label: 'Every 14 days (Biweekly)' },
  { days: 30, label: 'Every 30 days (Monthly)' },
  { days: 90, label: 'Every 90 days (Quarterly)' },
];

export function ScheduleCheckupDialog({
  open,
  alert,
  editingSchedule = null,
  staffMembers = [],
  departments = [],
  defaultDepartmentId = null,
  isAdmin = false,
  isSubmitting = false,
  errorMessage = null,
  onClose,
  onSubmit,
}: ScheduleCheckupDialogProps) {
  const { reportableCategories } = useIssueCategories();
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<CreateSchedulePayload['category']>('ELECTRICITY');
  const [priority, setPriority] = useState<CreateSchedulePayload['priority']>('MEDIUM');
  const [departmentId, setDepartmentId] = useState<string>('');
  const [assignedStaffId, setAssignedStaffId] = useState<string>('');
  const [intervalDays, setIntervalDays] = useState<number>(30);
  const [description, setDescription] = useState('');
  const [createWorkOrderNow, setCreateWorkOrderNow] = useState(true);

  const isEditing = Boolean(editingSchedule);

  const { data: adminDepartmentStaff = [] } = useQuery<StaffWorkloadMember[]>({
    queryKey: ['department-staff', departmentId],
    queryFn: async () => {
      const res = await fetchWithAuth(
        `/api/users/department-staff?departmentId=${encodeURIComponent(departmentId)}`
      );
      if (!res.ok) return [];
      return res.json();
    },
    enabled: Boolean(open && isAdmin && departmentId),
  });

  const effectiveStaffMembers = isAdmin ? adminDepartmentStaff : staffMembers;

  useEffect(() => {
    if (!open) return;
    if (editingSchedule) {
      setTitle(editingSchedule.title);
      setLocation(editingSchedule.location);
      setCategory(editingSchedule.category);
      setPriority(
        (PRIORITIES.includes(editingSchedule.priority as CreateSchedulePayload['priority'])
          ? editingSchedule.priority
          : 'MEDIUM') as CreateSchedulePayload['priority']
      );
      setDepartmentId(editingSchedule.departmentId ?? '');
      setAssignedStaffId(editingSchedule.assignedStaffId ?? '');
      setIntervalDays(editingSchedule.intervalDays);
      setDescription(editingSchedule.description);
      setCreateWorkOrderNow(false);
    } else if (alert) {
      setTitle(alert.suggestedTitle);
      setLocation(alert.locationSummary);
      setCategory(alert.category as CreateSchedulePayload['category']);
      setPriority(alert.severity === 'CRITICAL_PATTERN' ? 'HIGH' : 'MEDIUM');
      setDepartmentId(alert.departmentId ?? defaultDepartmentId ?? '');
      setAssignedStaffId('');
      setIntervalDays(alert.suggestedIntervalDays);
      setDescription(alert.suggestedChecklist);
      setCreateWorkOrderNow(true);
    } else {
      setTitle('[PM] Scheduled preventive inspection');
      setLocation('');
      setCategory('ELECTRICITY');
      setPriority('MEDIUM');
      setDepartmentId(defaultDepartmentId ?? '');
      setAssignedStaffId('');
      setIntervalDays(30);
      setDescription(
        '1. Inspect recurring equipment components and wear items.\n2. Perform preventive calibration or cleaning.\n3. Verify stable operation and log findings.'
      );
      setCreateWorkOrderNow(true);
    }
  }, [open, alert, editingSchedule, defaultDepartmentId]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void onSubmit({
      ...(alert ? { fingerprintKey: alert.fingerprintKey, sourceIssueCount: alert.occurrences } : {}),
      title: title.trim(),
      location: location.trim(),
      category,
      priority,
      latitude: alert?.latitude ?? null,
      longitude: alert?.longitude ?? null,
      departmentId: departmentId || null,
      assignedStaffId: assignedStaffId || null,
      intervalDays,
      description: description.trim(),
      status: 'ACTIVE',
      createWorkOrderNow,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-pm-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-border bg-card shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-mint)] text-primary dark:bg-primary/15 dark:text-[#7FE0C7]">
              <CalendarClock className="h-4 w-4" />
            </div>
            <div>
              <h2 id="schedule-pm-title" className="text-[15px] font-semibold text-foreground">
                {isEditing
                  ? 'Edit Preventive Maintenance Schedule'
                  : alert
                    ? 'Convert Chronic Fault to Preventive Checkup'
                    : 'New Preventive Maintenance Schedule'}
              </h2>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                {isEditing
                  ? 'Adjust schedule cadence, checklist, assigned department, or lead technician.'
                  : alert
                    ? `Detected ${alert.occurrences} reports in ${alert.windowDays} days at ${alert.locationSummary}.`
                    : 'Create a recurring facility inspection schedule and optional immediate work order.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2 text-[12.5px] font-medium text-destructive"
            >
              {errorMessage}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="pm-title" className="text-[12.5px]">
              Schedule Title
            </Label>
            <Input
              id="pm-title"
              value={title}
              maxLength={120}
              required
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pm-location" className="text-[12.5px]">
                Location / Asset Zone
              </Label>
              <Input
                id="pm-location"
                value={location}
                maxLength={160}
                required
                placeholder="e.g. Main Library 3rd Floor"
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pm-cadence" className="text-[12.5px]">
                Inspection Cadence
              </Label>
              <select
                id="pm-cadence"
                value={intervalDays}
                onChange={(e) => setIntervalDays(Number(e.target.value))}
                className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-[13px] text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-ring"
              >
                {CADENCES.map((c) => (
                  <option key={c.days} value={c.days}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pm-category" className="text-[12.5px]">
                Category
              </Label>
              <select
                id="pm-category"
                value={category}
                disabled={Boolean(alert)}
                onChange={(e) => setCategory(e.target.value as CreateSchedulePayload['category'])}
                className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-[13px] text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-ring disabled:opacity-60"
              >
                {reportableCategories.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pm-priority" className="text-[12.5px]">
                Work Order Priority
              </Label>
              <select
                id="pm-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as CreateSchedulePayload['priority'])}
                className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-[13px] text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-ring"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isAdmin && departments.length > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="pm-dept" className="text-[12.5px]">
                Responsible Department
              </Label>
              <select
                id="pm-dept"
                value={departmentId}
                onChange={(e) => {
                  setDepartmentId(e.target.value);
                  setAssignedStaffId('');
                }}
                className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-[13px] text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-ring"
              >
                <option value="">Unassigned</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {(!isAdmin ? staffMembers.length > 0 : Boolean(departmentId)) && (
            <div className="space-y-1.5">
              <Label htmlFor="pm-staff" className="text-[12.5px]">
                Lead Technician (Optional)
              </Label>
              <select
                id="pm-staff"
                value={assignedStaffId}
                onChange={(e) => setAssignedStaffId(e.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-[13px] text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-ring"
              >
                <option value="">Assign later from Work Queue</option>
                {effectiveStaffMembers.map((staff) => (
                  <option key={staff.id} value={staff.id}>
                    {formatTechnicianOptionLabel(staff)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="pm-checklist" className="text-[12.5px]">
              Preventive Inspection Checklist
            </Label>
            <textarea
              id="pm-checklist"
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-[12.5px] leading-relaxed text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-ring"
            />
          </div>

          {!isEditing && (
            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-secondary/25 px-3 py-2.5 text-[12.5px]">
              <input
                type="checkbox"
                checked={createWorkOrderNow}
                onChange={(e) => setCreateWorkOrderNow(e.target.checked)}
                className="h-4 w-4 rounded border-input accent-primary"
              />
              <span>
                <span className="font-medium text-foreground">Create first [PM] inspection work order now</span>
                <span className="block text-[11px] text-muted-foreground">
                  Places an actionable inspection ticket in the Work Queue immediately.
                </span>
              </span>
            </label>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting} className="gap-1.5">
              {isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5" />
              )}
              {isEditing ? 'Save Schedule Changes' : 'Save Preventive Checkup'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
