import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { IssueDetail } from '@/features/issues/components/detail/IssueDetail';
import type { IssueDetailData, IssueDetailPermissions } from '@/features/issues/components/detail/types';

vi.mock('@/components/layout/topbar', () => ({
  default: () => <div data-testid="topbar" />,
}));

vi.mock('@/features/issues/components/detail/RoomRepairMemoryCard', () => ({
  RoomRepairMemoryCard: () => <div data-testid="room-repair-memory" />,
}));

const sampleIssue: IssueDetailData = {
  id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3',
  title: 'Leaking pipe in Dormitory Block A',
  description: 'Water pooling outside room 204.',
  category: 'WATER',
  status: 'ASSIGNED',
  priority: 'HIGH',
  location: 'Dormitory Block A, Floor 2',
  affectedStudentsCount: 12,
  impactLevel: 'MEDIUM',
  createdAt: new Date('2026-11-26T08:00:00Z').toISOString(),
  updatedAt: new Date('2026-11-26T08:30:00Z').toISOString(),
  author: { name: 'Sam Student' },
  assignedDepartment: { id: 'dept-water', name: 'Water' },
  assignedStaff: { id: 'staff-1', name: 'Jordan Plumber' },
};

const studentPermissions: IssueDetailPermissions = {
  canEdit: false,
  canAssignDepartment: false,
  canAssignStaff: false,
  canChangeStatus: false,
  canComment: true,
  canViewInternalNotes: false,
  canUploadAfterPhoto: false,
  canPrintWorkOrder: false,
};

const staffPermissions: IssueDetailPermissions = {
  canEdit: true,
  canAssignDepartment: false,
  canAssignStaff: false,
  canChangeStatus: true,
  canComment: true,
  canViewInternalNotes: true,
  canUploadAfterPhoto: true,
  canPrintWorkOrder: true,
};

describe('IssueDetail work order print gating', () => {
  it('hides Print Work Order button and WorkOrderPrintSheet from students', () => {
    render(
      <IssueDetail
        issue={sampleIssue}
        permissions={studentPermissions}
        backUrl="/student/issues"
      />
    );

    expect(screen.queryByRole('button', { name: /Print Work Order/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Printable Field Work Order')).not.toBeInTheDocument();
  });

  it('shows Print Work Order button and WorkOrderPrintSheet for staff/admin and triggers print', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    render(
      <IssueDetail
        issue={sampleIssue}
        permissions={staffPermissions}
        backUrl="/department/issues"
      />
    );

    const printButton = screen.getByRole('button', { name: /Print Work Order/i });
    expect(printButton).toBeInTheDocument();
    expect(screen.getByLabelText('Printable Field Work Order')).toBeInTheDocument();

    fireEvent.click(printButton);
    expect(printSpy).toHaveBeenCalledTimes(1);

    printSpy.mockRestore();
  });

  it('falls back to hiding print UI when canPrintWorkOrder is omitted and canViewInternalNotes is false', () => {
    const { canPrintWorkOrder: _omitted, ...legacyStudentPermissions } = studentPermissions;
    void _omitted;

    render(
      <IssueDetail
        issue={sampleIssue}
        permissions={legacyStudentPermissions}
        backUrl="/student/issues"
      />
    );

    expect(screen.queryByRole('button', { name: /Print Work Order/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Printable Field Work Order')).not.toBeInTheDocument();
  });
});
