import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DepartmentSlaScorecard } from '@/features/dashboard/components/admin-analytics/DepartmentSlaScorecard';
import type { DepartmentScorecardRow } from '@/features/dashboard/utils/department-scorecard';

const mocks = vi.hoisted(() => ({
  downloadCsv: vi.fn(),
}));

vi.mock('@/lib/csv', () => ({
  downloadCsv: mocks.downloadCsv,
  getCsvDateStamp: () => '2026-11-27',
}));

const ROWS: DepartmentScorecardRow[] = [
  {
    departmentId: 'dept-elec',
    departmentName: 'Electrical',
    isOperational: true,
    totalIssues: 12,
    activeIssues: 2,
    resolvedIssues: 10,
    rejectedIssues: 0,
    resolutionRate: 83,
    currentlyOverdueCount: 0,
    slaMetCount: 9,
    slaBreachedCount: 1,
    slaComplianceRate: 90,
    avgResolutionHours: 5.4,
    avgRating: 4.8,
    ratedCount: 6,
  },
  {
    departmentId: 'dept-plumb',
    departmentName: 'Plumbing',
    isOperational: true,
    totalIssues: 8,
    activeIssues: 3,
    resolvedIssues: 5,
    rejectedIssues: 0,
    resolutionRate: 63,
    currentlyOverdueCount: 2,
    slaMetCount: 4,
    slaBreachedCount: 3,
    slaComplianceRate: 57,
    avgResolutionHours: 18.2,
    avgRating: 3.9,
    ratedCount: 4,
  },
];

describe('DepartmentSlaScorecard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders per-department SLA metrics, supports sorting, and exports scorecard CSV', () => {
    render(<DepartmentSlaScorecard rows={ROWS} range="30d" />);

    expect(screen.getByText('Electrical')).toBeInTheDocument();
    expect(screen.getByText('Plumbing')).toBeInTheDocument();
    expect(screen.getByText('90%')).toBeInTheDocument();
    expect(screen.getByText('2 overdue')).toBeInTheDocument();
    expect(screen.getByText('4.8')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Export Scorecard CSV/i }));
    expect(mocks.downloadCsv).toHaveBeenCalledTimes(1);
    expect(mocks.downloadCsv).toHaveBeenCalledWith(
      'department-sla-scorecard-30d-2026-11-27.csv',
      expect.any(Array),
      expect.arrayContaining([
        expect.arrayContaining(['Electrical', 'Operational', 12, 2, 10, '83%', '90%']),
      ])
    );
  });

  it('disables CSV export and shows empty state when scorecard has no rows', () => {
    render(<DepartmentSlaScorecard rows={[]} range="7d" />);

    expect(screen.getByText('No department scorecard data')).toBeInTheDocument();
    const exportBtn = screen.getByRole('button', { name: /Export Scorecard CSV/i });
    expect(exportBtn).toBeDisabled();
    fireEvent.click(exportBtn);
    expect(mocks.downloadCsv).not.toHaveBeenCalled();
  });
});
