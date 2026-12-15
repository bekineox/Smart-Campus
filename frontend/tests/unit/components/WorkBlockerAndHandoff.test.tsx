import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  WorkBlockerBadge,
  WorkBlockerBanner,
} from '@/features/issues/components/WorkBlockerBadge';
import { IssueBlockerCard } from '@/features/issues/components/detail/IssueBlockerCard';
import { ShiftHandoffDialog } from '@/features/departments/components/ShiftHandoffDialog';
import type { IssueBlockerInfo } from '@/shared';

const sampleBlocker: IssueBlockerInfo = {
  reason: 'WAITING_PARTS',
  label: 'Waiting for Spare Parts',
  etaNote: 'Replacement valve arrives Tuesday',
  setAt: new Date().toISOString(),
  setById: 'tech-1',
  setByName: 'Alex Tech',
};

describe('WorkBlocker & ShiftHandoff UI components', () => {
  it('WorkBlockerBadge and WorkBlockerBanner display blocker status and ETA transparently', () => {
    render(
      <div>
        <WorkBlockerBadge blocker={sampleBlocker} showEta />
        <WorkBlockerBanner blocker={sampleBlocker} />
      </div>
    );

    expect(screen.getByText('Waiting for Spare Parts')).toBeInTheDocument();
    expect(screen.getByText(/Work On Hold: Waiting for Spare Parts/)).toBeInTheDocument();
    expect(screen.getByText(/ETA \/ Update: Replacement valve arrives Tuesday/)).toBeInTheDocument();
  });

  it('IssueBlockerCard allows tagging and clearing a work blocker', () => {
    const onSaveBlocker = vi.fn();
    render(
      <IssueBlockerCard
        status="IN_PROGRESS"
        blocker={sampleBlocker}
        canManage={true}
        onSaveBlocker={onSaveBlocker}
      />
    );

    const safetyRadio = screen.getByRole('radio', { name: /Safety Isolation Required/i });
    fireEvent.click(safetyRadio);

    const etaInput = screen.getByLabelText(/Optional ETA \/ Access Note/i);
    fireEvent.change(etaInput, { target: { value: 'Power isolation tonight 11 PM' } });

    fireEvent.click(screen.getByRole('button', { name: /Update Work Blocker/i }));
    expect(onSaveBlocker).toHaveBeenCalledWith({
      reason: 'SAFETY_ISOLATION',
      etaNote: 'Power isolation tonight 11 PM',
    });

    fireEvent.click(screen.getByRole('button', { name: /Clear Blocker/i }));
    expect(onSaveBlocker).toHaveBeenCalledWith({
      reason: null,
      etaNote: null,
    });
  });

  it('ShiftHandoffDialog submits 1-click teammate transfer with handoff note', () => {
    const onSubmit = vi.fn();
    render(
      <ShiftHandoffDialog
        open={true}
        onOpenChange={() => {}}
        openTickets={[
          {
            id: '33333333-3333-4333-8333-333333333331',
            title: 'Lab 204 breaker tripped',
            category: 'ELECTRICITY',
            status: 'IN_PROGRESS',
            priority: 'HIGH',
            location: 'Science Building, 2nd Floor',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ]}
        teammates={[
          {
            id: '22222222-2222-4222-8222-222222222222',
            name: 'Sam Tech',
            availability: 'AVAILABLE',
            specialty: 'Electrical',
            activeCount: 1,
          },
        ]}
        onSubmit={onSubmit}
      />
    );

    expect(screen.getByText(/Clocking Off Duty — Shift Handoff/i)).toBeInTheDocument();
    expect(screen.getByText('Lab 204 breaker tripped')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Brief Shift Handoff Note/i), {
      target: { value: 'Needs final load test.' },
    });

    fireEvent.click(
      screen.getByRole('button', { name: /Complete Handoff & Clock Off Duty/i })
    );

    expect(onSubmit).toHaveBeenCalledWith({
      action: 'TRANSFER',
      targetStaffId: '22222222-2222-4222-8222-222222222222',
      handoffNote: 'Needs final load test.',
      issueIds: ['33333333-3333-4333-8333-333333333331'],
    });
  });
});
