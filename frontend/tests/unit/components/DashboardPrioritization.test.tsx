import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckCircle2 } from 'lucide-react';
import StudentDashboardPage from '@/app/(portal)/student/dashboard/page';
import { DashboardSectionTabs } from '@/features/dashboard/components/DashboardSectionTabs';
import { KpiStrip } from '@/features/dashboard/components/KpiStrip';
import { NextActionHero } from '@/features/dashboard/components/NextActionHero';
import {
  countDepartmentSlaRisks,
  pickNextDepartmentAction,
} from '@/features/departments/utils/next-sla-action';
import type { RouteIssueInput } from '@/features/issues/utils/field-route';

const pushMock = vi.fn();
const dashboardHookMock = vi.fn();
const upvoteHookMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
}));

vi.mock('@/components/layout/topbar', () => ({
  default: () => <div data-testid="topbar" />,
}));

vi.mock('@/features/issues/components/QrAssetScannerDialog', () => ({
  QrAssetScannerDialog: () => null,
}));

vi.mock('@/features/issues/components/MyBuildingsWatchCard', () => ({
  MyBuildingsWatchCard: () => <div data-testid="buildings-watch" />,
}));

vi.mock('@/features/dashboard/hooks/use-student-dashboard', () => ({
  useStudentDashboard: () => dashboardHookMock(),
}));

vi.mock('@/features/issues/hooks/use-upvote-issue', () => ({
  useUpvoteIssue: () => upvoteHookMock(),
}));

function renderWithQuery(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('Dashboard prioritization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    upvoteHookMock.mockReturnValue({
      mutate: vi.fn(),
      isError: false,
      error: null,
      reset: vi.fn(),
    });
    dashboardHookMock.mockReturnValue({
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
      dashboardData: { stats: {} },
      kpis: [],
      campusStats: { openIssues: 3, resolvedIssues: 7 },
      recentIssues: [],
      trendingIssues: [],
      mappedRecentUpdates: [],
      recentlyFixed: [],
      awaitingVerification: [],
      impactSummary: { impactScore: 0, rank: null, studentsHelped: 0, badges: [] },
      leaderboard: [],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('caps the KPI strip to the first 4 cards on mobile and lays them out in a compact grid', () => {
    const items = Array.from({ length: 5 }, (_, index) => ({
      label: `Metric ${index + 1}`,
      value: index + 1,
    }));

    const { container } = render(<KpiStrip items={items} />);

    const grid = container.firstElementChild as HTMLElement;
    expect(grid.className).toContain('grid-cols-2');
    expect(screen.getByText('Metric 4').closest('[data-mobile-hidden]')).toBeNull();
    const hiddenCell = screen.getByText('Metric 5').closest('[data-mobile-hidden]');
    expect(hiddenCell).not.toBeNull();
    expect(hiddenCell?.className).toContain('max-md:hidden');
  });

  it('only mounts the active dashboard section tab and supports keyboard navigation', () => {
    render(
      <DashboardSectionTabs
        ariaLabel="Test dashboard sections"
        defaultTabId="queue"
        tabs={[
          { id: 'queue', label: 'Work queue', content: <div>Queue panel</div> },
          { id: 'sla', label: 'SLA & lifecycle', badge: 2, content: <div>SLA panel</div> },
        ]}
      />
    );

    expect(screen.getByText('Queue panel')).toBeInTheDocument();
    expect(screen.queryByText('SLA panel')).not.toBeInTheDocument();

    const queueTab = screen.getByRole('tab', { name: 'Work queue' });
    const slaTab = screen.getByRole('tab', { name: /SLA & lifecycle/i });
    expect(queueTab).toHaveAttribute('aria-selected', 'true');
    expect(slaTab).toHaveAttribute('aria-selected', 'false');
    expect(within(slaTab).getByText('2')).toBeInTheDocument();

    fireEvent.click(slaTab);
    expect(screen.getByText('SLA panel')).toBeInTheDocument();
    expect(screen.queryByText('Queue panel')).not.toBeInTheDocument();
    expect(screen.getByRole('tabpanel')).toHaveAttribute(
      'aria-labelledby',
      slaTab.getAttribute('id')
    );

    fireEvent.keyDown(slaTab, { key: 'ArrowRight' });
    expect(screen.getByText('Queue panel')).toBeInTheDocument();
    expect(queueTab).toHaveAttribute('aria-selected', 'true');
  });

  it('renders a NextActionHero with primary navigation and secondary action support', () => {
    const onSecondary = vi.fn();
    render(
      <NextActionHero
        eyebrow="Next action · SLA breached"
        title="Lab 204 breaker overheating"
        description="Ticket SC-204 · Science Building · 2h overdue."
        icon={CheckCircle2}
        tone="critical"
        primaryAction={{ label: 'Open ticket', href: '/department/issues/iss-1' }}
        secondaryAction={{ label: 'Start work', onClick: onSecondary }}
      />
    );

    expect(screen.getByRole('link', { name: 'Open ticket' })).toHaveAttribute(
      'href',
      '/department/issues/iss-1'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Start work' }));
    expect(onSecondary).toHaveBeenCalledTimes(1);
  });

  it('promotes the student verification hero and keeps secondary widgets behind tabs', () => {
    dashboardHookMock.mockReturnValueOnce({
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
      dashboardData: { stats: {} },
      kpis: [],
      campusStats: { openIssues: 3, resolvedIssues: 7 },
      recentIssues: [],
      trendingIssues: [],
      mappedRecentUpdates: [],
      recentlyFixed: [],
      awaitingVerification: [
        {
          id: 'iss-verify-1',
          title: 'Broken door',
          category: 'DOOR_AND_WINDOW',
          location: 'Library, Floor 1',
          departmentName: 'Facilities',
          updatedAt: new Date().toISOString(),
        },
      ],
      impactSummary: { impactScore: 0, rank: null, studentsHelped: 0, badges: [] },
      leaderboard: [],
    });

    renderWithQuery(<StudentDashboardPage />);

    expect(
      screen.getByRole('heading', {
        name: /Broken door is ready for your verification/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Review & verify/i })).toHaveAttribute(
      'href',
      '/student/issues/iss-verify-1'
    );

    expect(screen.getByRole('tablist', { name: /Student dashboard sections/i })).toBeInTheDocument();
    expect(screen.getByText('Recent Campus Issues')).toBeInTheDocument();
    expect(screen.queryByTestId('buildings-watch')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /My buildings/i }));
    expect(screen.getByTestId('buildings-watch')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Needs verification/i }));
    expect(
      screen.getByRole('region', { name: /Issues needing your verification/i })
    ).toBeInTheDocument();
  });

  it('picks the next department action by SLA urgency (overdue > due-soon > assigned)', () => {
    vi.useFakeTimers();
    const now = new Date('2026-12-17T12:00:00.000Z');
    vi.setSystemTime(now);

    const issue = (
      id: string,
      status: string,
      priority: string,
      hoursAgo: number
    ): RouteIssueInput => ({
      id,
      title: `Issue ${id}`,
      category: 'ELECTRICITY',
      status,
      priority,
      location: 'Science Building, Lab 204',
      createdAt: new Date(now.getTime() - hoursAgo * 60 * 60 * 1000).toISOString(),
      updatedAt: now.toISOString(),
    });

    const onTrackAssigned = issue('assigned', 'ASSIGNED', 'LOW', 1);
    const dueSoon = issue('due-soon', 'IN_PROGRESS', 'HIGH', 20); // 4h left of 24h SLA
    const overdue = issue('overdue', 'ASSIGNED', 'CRITICAL', 5); // 1h past 4h SLA

    expect(pickNextDepartmentAction([onTrackAssigned])?.issue.id).toBe('assigned');
    expect(pickNextDepartmentAction([onTrackAssigned])?.reason).toBe('assigned');
    expect(pickNextDepartmentAction([onTrackAssigned, dueSoon])?.issue.id).toBe('due-soon');
    expect(pickNextDepartmentAction([onTrackAssigned, dueSoon])?.reason).toBe('due-soon');
    expect(pickNextDepartmentAction([onTrackAssigned, dueSoon, overdue])?.issue.id).toBe('overdue');
    expect(pickNextDepartmentAction([onTrackAssigned, dueSoon, overdue])?.isSlaBreach).toBe(true);
    expect(countDepartmentSlaRisks([onTrackAssigned, dueSoon, overdue])).toBe(2);
    expect(pickNextDepartmentAction([])).toBeNull();
  });
});
