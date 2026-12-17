'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Loader2, Sparkles, UserCheck, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  formatTechnicianOptionLabel,
  getAvailabilityLabel,
  pickLeastBusyTechnician,
  type StaffWorkloadMember,
} from '@/features/departments/utils/staff-workload';

interface TechnicianPickerProps {
  staffMembers: StaffWorkloadMember[];
  leadStaffId?: string | null;
  helperStaffIds?: string[];
  isAssigning?: boolean;
  onSaveAssignment: (leadStaffId: string | null, helperStaffIds: string[]) => void | Promise<unknown>;
}

const AVAILABILITY_DOT: Record<StaffWorkloadMember['availability'], string> = {
  AVAILABLE: 'bg-emerald-500',
  ON_SITE: 'bg-amber-500',
  OFF_DUTY: 'bg-muted-foreground/50',
};

export function TechnicianPicker({
  staffMembers,
  leadStaffId,
  helperStaffIds = [],
  isAssigning = false,
  onSaveAssignment,
}: TechnicianPickerProps) {
  const [draftLeadId, setDraftLeadId] = useState<string>(leadStaffId ?? '');
  const [draftHelperIds, setDraftHelperIds] = useState<string[]>(helperStaffIds);

  const normalizedPropHelpers = useMemo(
    () => [...helperStaffIds].sort().join(','),
    [helperStaffIds]
  );

  useEffect(() => {
    setDraftLeadId(leadStaffId ?? '');
    setDraftHelperIds(helperStaffIds);
  }, [leadStaffId, normalizedPropHelpers, helperStaffIds]);

  const suggested = useMemo(
    () => pickLeastBusyTechnician(staffMembers),
    [staffMembers]
  );

  const normalizedDraftHelpers = useMemo(
    () => [...draftHelperIds].sort().join(','),
    [draftHelperIds]
  );

  const hasChanges =
    draftLeadId !== (leadStaffId ?? '') ||
    normalizedDraftHelpers !== normalizedPropHelpers;

  const availableHelpers = useMemo(
    () => staffMembers.filter((m) => m.id !== draftLeadId),
    [staffMembers, draftLeadId]
  );

  const handleLeadChange = (nextLeadId: string) => {
    setDraftLeadId(nextLeadId);
    if (nextLeadId) {
      setDraftHelperIds((prev) => prev.filter((id) => id !== nextLeadId));
    }
  };

  const handleSuggest = () => {
    if (!suggested) return;
    handleLeadChange(suggested.id);
  };

  const toggleHelper = (userId: string) => {
    setDraftHelperIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleReset = () => {
    setDraftLeadId(leadStaffId ?? '');
    setDraftHelperIds(helperStaffIds);
  };

  const handleSave = () => {
    void onSaveAssignment(draftLeadId || null, draftHelperIds);
  };

  return (
    <div className="space-y-3 rounded-lg border border-border/80 bg-muted/20 p-3">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="lead-technician-select"
            className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground"
          >
            <UserCheck className="h-3.5 w-3.5" />
            Lead Technician
          </label>
          {suggested && (
            <button
              type="button"
              onClick={handleSuggest}
              disabled={isAssigning || draftLeadId === suggested.id}
              className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[12px] font-medium text-emerald-700 transition-colors hover:bg-emerald-500/20 disabled:opacity-50 dark:text-emerald-300"
              title={`Suggest least busy: ${suggested.name || suggested.email} (${suggested.activeCount} active)`}
            >
              <Sparkles className="h-3 w-3" />
              Suggest Least Busy
            </button>
          )}
        </div>

        <select
          id="lead-technician-select"
          value={draftLeadId}
          disabled={isAssigning}
          onChange={(e) => handleLeadChange(e.target.value)}
          className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
        >
          <option value="">Unassigned</option>
          {staffMembers.map((staff) => (
            <option key={staff.id} value={staff.id}>
              {formatTechnicianOptionLabel(staff)}
              {staff.specialty ? ` [${staff.specialty}]` : ''}
            </option>
          ))}
        </select>
        <p className="text-[12px] text-muted-foreground">
          Lead owns status updates &amp; final completion photo.
        </p>
      </div>

      {availableHelpers.length > 0 && (
        <div className="space-y-1.5 border-t border-border/60 pt-2.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Users className="h-3.5 w-3.5" />
              Assisting Crew ({draftHelperIds.length})
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {availableHelpers.map((staff) => {
              const selected = draftHelperIds.includes(staff.id);
              const name = staff.name?.trim() || staff.email;
              return (
                <button
                  key={staff.id}
                  type="button"
                  disabled={isAssigning}
                  onClick={() => toggleHelper(staff.id)}
                  title={`${name} · ${staff.activeCount} active · ${getAvailabilityLabel(staff.availability)}${staff.specialty ? ` · ${staff.specialty}` : ''}`}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors ${
                    selected
                      ? 'border-primary/40 bg-primary/10 font-medium text-primary'
                      : 'border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${AVAILABILITY_DOT[staff.availability]}`} />
                  <span>{name}</span>
                  <span className="text-[12px] opacity-75">({staff.activeCount})</span>
                  {selected && <Check className="h-3 w-3" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {hasChanges && (
        <div className="flex items-center justify-end gap-2 border-t border-border/60 pt-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isAssigning}
            onClick={handleReset}
            className="h-7 px-2 text-xs"
          >
            Reset
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={isAssigning}
            onClick={handleSave}
            className="h-7 gap-1 px-2.5 text-xs"
          >
            {isAssigning ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
            Save Dispatch
          </Button>
        </div>
      )}
    </div>
  );
}
