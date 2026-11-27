'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import type { ShiftHandoffAction, StaffAvailability } from '@/shared';
import { getAvailabilityLabel } from '@/features/departments/utils/staff-workload';
import {
  ShiftHandoffDialog,
  type ShiftHandoffTeammate,
  type ShiftHandoffTicket,
} from '@/features/departments/components/ShiftHandoffDialog';

interface ShiftAvailabilityMenuProps {
  availability?: StaffAvailability;
  onSuccessMessage?: (message: string) => void;
  onErrorMessage?: (message: string) => void;
}

export function ShiftAvailabilityMenu({
  availability = 'AVAILABLE',
  onSuccessMessage,
  onErrorMessage,
}: ShiftAvailabilityMenuProps) {
  const queryClient = useQueryClient();
  const [handoffOpen, setHandoffOpen] = useState(false);
  const [handoffData, setHandoffData] = useState<{
    openTickets: ShiftHandoffTicket[];
    teammates: ShiftHandoffTeammate[];
  }>({ openTickets: [], teammates: [] });
  const [checkingHandoff, setCheckingHandoff] = useState(false);
  const [handoffError, setHandoffError] = useState<string | null>(null);

  const invalidateStaffAndQueue = () => {
    queryClient.invalidateQueries({ queryKey: ['user-profile'] });
    queryClient.invalidateQueries({ queryKey: ['department-all-issues'] });
    queryClient.invalidateQueries({ queryKey: ['department-dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['department-staff-members'] });
    queryClient.invalidateQueries({ queryKey: ['department-staff'] });
  };

  const updateAvailabilityMutation = useMutation({
    mutationFn: async (nextAvailability: StaffAvailability) => {
      const response = await fetchWithAuth('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ availability: nextAvailability }),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to update status');
      }
      return response.json();
    },
    onSuccess: (_data, nextAvailability) => {
      invalidateStaffAndQueue();
      onSuccessMessage?.(`Shift status updated to ${getAvailabilityLabel(nextAvailability)}.`);
    },
    onError: (err: Error) => onErrorMessage?.(err.message),
  });

  const handoffMutation = useMutation({
    mutationFn: async (payload: {
      action: ShiftHandoffAction;
      targetStaffId?: string | null;
      handoffNote?: string | null;
      issueIds: string[];
    }) => {
      setHandoffError(null);
      const response = await fetchWithAuth('/api/auth/shift-handoff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to complete shift handoff');
      }
      return response.json() as Promise<{
        handedOffCount: number;
        action: ShiftHandoffAction;
        targetStaffName?: string | null;
      }>;
    },
    onSuccess: (result) => {
      setHandoffOpen(false);
      invalidateStaffAndQueue();
      const summary =
        result.action === 'TRANSFER' && result.targetStaffName
          ? `Clocked Off Duty and transferred ${result.handedOffCount} ticket(s) to ${result.targetStaffName}.`
          : result.action === 'RELEASE'
            ? `Clocked Off Duty and released ${result.handedOffCount} ticket(s) to the department queue.`
            : `Clocked Off Duty (${result.handedOffCount} ticket(s) kept assigned).`;
      onSuccessMessage?.(summary);
    },
    onError: (err: Error) => setHandoffError(err.message),
  });

  const handleAvailabilitySelect = async (next: StaffAvailability) => {
    if (next !== 'OFF_DUTY' || availability === 'OFF_DUTY') {
      updateAvailabilityMutation.mutate(next);
      return;
    }

    setCheckingHandoff(true);
    setHandoffError(null);
    try {
      const response = await fetchWithAuth('/api/auth/shift-handoff');
      if (response.ok) {
        const data = (await response.json()) as {
          openTickets?: ShiftHandoffTicket[];
          teammates?: ShiftHandoffTeammate[];
        };
        const openTickets = data.openTickets ?? [];
        if (openTickets.length > 0) {
          setHandoffData({
            openTickets,
            teammates: data.teammates ?? [],
          });
          setHandoffOpen(true);
          return;
        }
      }
      // No open ASSIGNED / IN_PROGRESS tickets -> switch directly to OFF_DUTY
      updateAvailabilityMutation.mutate('OFF_DUTY');
    } catch {
      updateAvailabilityMutation.mutate('OFF_DUTY');
    } finally {
      setCheckingHandoff(false);
    }
  };

  const isBusy =
    updateAvailabilityMutation.isPending ||
    checkingHandoff ||
    handoffMutation.isPending;

  return (
    <>
      <div className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-[12px]">
        <span className="text-muted-foreground">Status:</span>
        <select
          aria-label="My availability status"
          value={availability}
          disabled={isBusy}
          onChange={(e) =>
            handleAvailabilitySelect(e.target.value as StaffAvailability)
          }
          className="bg-transparent font-semibold text-foreground outline-none disabled:opacity-60"
        >
          <option value="AVAILABLE">{getAvailabilityLabel('AVAILABLE')}</option>
          <option value="ON_SITE">{getAvailabilityLabel('ON_SITE')}</option>
          <option value="OFF_DUTY">{getAvailabilityLabel('OFF_DUTY')}</option>
        </select>
        {isBusy && (
          <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
        )}
      </div>

      <ShiftHandoffDialog
        open={handoffOpen}
        onOpenChange={setHandoffOpen}
        openTickets={handoffData.openTickets}
        teammates={handoffData.teammates}
        isSubmitting={handoffMutation.isPending}
        errorMessage={handoffError}
        onSubmit={(payload) => handoffMutation.mutate(payload)}
      />
    </>
  );
}
