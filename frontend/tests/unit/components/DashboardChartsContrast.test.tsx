import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TrendChart } from '@/features/dashboard/components/TrendChart';
import { StatusDistribution } from '@/features/dashboard/components/admin-analytics/StatusDistribution';
import { StudentSatisfactionCard } from '@/features/departments/components/analytics/StudentSatisfactionCard';

describe('Dashboard graphical contrast & rendering', () => {
  it('renders TrendChart series bars and legend swatches with SC 1.4.11 compliant light-mode fills', () => {
    const { container } = render(
      <TrendChart
        data={[
          { label: 'Oct', opened: 12, resolved: 9, total: 21 },
          { label: 'Nov', opened: 8, resolved: 6, total: 14 },
        ]}
      />
    );

    expect(screen.getByTitle('Oct: 12 opened')).toBeInTheDocument();
    expect(screen.getByTitle('Oct: 9 resolved')).toBeInTheDocument();
    expect(screen.getByText('20')).toBeInTheDocument();
    expect(screen.getByText('15')).toBeInTheDocument();

    const resolvedBar = screen.getByTitle('Oct: 9 resolved');
    expect(resolvedBar).toHaveClass('bg-teal-600', 'dark:bg-[#7FE0C7]');
    expect(resolvedBar).not.toHaveClass('bg-[var(--teal)]');
    expect(container.querySelector('.bg-\\[var\\(--teal\\)\\]')).toBeNull();
  });

  it('renders TrendChart empty state when all series values are zero', () => {
    render(<TrendChart data={[{ label: 'Nov', opened: 0, resolved: 0, total: 0 }]} />);
    expect(screen.getByText('No trend data yet')).toBeInTheDocument();
  });

  it('renders StatusDistribution lifecycle bars with distinct high-contrast colors', () => {
    const { container } = render(
      <StatusDistribution
        stats={{
          total: 20,
          byStatus: {
            REPORTED: 5,
            ASSIGNED: 4,
            IN_PROGRESS: 3,
            VERIFICATION: 4,
            RESOLVED: 3,
            REJECTED: 1,
          },
          byCategory: {},
          byPriority: {},
          resolutionRate: 15,
          activeQueue: 16,
        }}
      />
    );

    const verificationLink = screen.getByRole('link', { name: /Verification/i });
    expect(verificationLink).toHaveAttribute('href', '/admin/issues?status=VERIFICATION');
    expect(verificationLink.querySelector('.bg-teal-600.dark\\:bg-\\[\\#7FE0C7\\]')).not.toBeNull();
    expect(container.querySelector('.bg-\\[var\\(--teal\\)\\]')).toBeNull();
  });

  it('renders StudentSatisfactionCard progress bar without low-contrast light gradient endpoint', () => {
    const { container } = render(
      <StudentSatisfactionCard
        data={{
          openIssues: 4,
          resolvedIssues: 12,
          averageResolutionTimeMs: 3_600_000,
          overdueIssues: 0,
          studentSatisfaction: 88,
          averageRating: 4.4,
          ratingsCount: 10,
          scoreboard: [],
        }}
      />
    );

    expect(screen.getByText('88%')).toBeInTheDocument();
    expect(container.querySelector('.to-teal-600.dark\\:to-\\[\\#7FE0C7\\]')).not.toBeNull();
    expect(container.querySelector('.to-\\[var\\(--teal\\)\\]')).toBeNull();
  });
});
