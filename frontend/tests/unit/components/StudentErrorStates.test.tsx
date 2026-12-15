import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import StudentDashboardPage from '@/app/(portal)/student/dashboard/page';
import { VerificationBanner } from '@/features/issues/components/student-detail/VerificationBanner';
import { AffectedStatus } from '@/features/issues/components/student-detail/AffectedStatus';
import { CommentForm } from '@/features/issues/components/detail/CommentForm';
import { MyBuildingsWatchCard } from '@/features/issues/components/MyBuildingsWatchCard';
import { useIssueComments } from '@/features/issues/hooks/use-issue-comments';

const fetchMock = vi.fn();
const pushMock = vi.fn();
const dashboardHookMock = vi.fn();
const upvoteHookMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
}));

vi.mock('@/lib/api', () => ({
  fetchWithAuth: (...args: unknown[]) => fetchMock(...args),
}));

vi.mock('@/components/layout/topbar', () => ({
  default: () => <div data-testid="topbar" />,
}));

vi.mock('@/features/issues/components/QrAssetScannerDialog', () => ({
  QrAssetScannerDialog: () => null,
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

describe('Student UI error state surfacing', () => {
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
      campusStats: { openIssues: 0, resolvedIssues: 0 },
      recentIssues: [],
      trendingIssues: [],
      mappedRecentUpdates: [],
      recentlyFixed: [],
      awaitingVerification: [],
      impactSummary: { impactScore: 0, rank: null, studentsHelped: 0, badges: [] },
      leaderboard: [],
    });
  });

  it('displays retryable error state when Student Dashboard fetch fails and surfaces upvote error', () => {
    const refetchMock = vi.fn();
    dashboardHookMock.mockReturnValueOnce({
      isLoading: false,
      isError: true,
      error: 'Database unavailable',
      refetch: refetchMock,
      dashboardData: undefined,
      kpis: [],
      campusStats: { openIssues: 0, resolvedIssues: 0 },
      recentIssues: [],
      trendingIssues: [],
      mappedRecentUpdates: [],
      recentlyFixed: [],
      awaitingVerification: [],
      impactSummary: { impactScore: 0, rank: null, studentsHelped: 0, badges: [] },
      leaderboard: [],
    });

    const { rerender } = renderWithQuery(<StudentDashboardPage />);

    expect(screen.getByRole('alert')).toHaveTextContent('Unable to load your dashboard');
    expect(screen.getByText('Database unavailable')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Try again/i }));
    expect(refetchMock).toHaveBeenCalledTimes(1);

    // Also surfaces upvote mutation errors on loaded dashboard
    const resetUpvoteMock = vi.fn();
    upvoteHookMock.mockReturnValueOnce({
      mutate: vi.fn(),
      isError: true,
      error: new Error('Vote limit reached'),
      reset: resetUpvoteMock,
    });

    rerender(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <StudentDashboardPage />
      </QueryClientProvider>
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Vote limit reached');
  });

  it('surfaces error alert on VerificationBanner failure', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: 'Rating must be between 1 and 5' }), { status: 400 })
    );

    renderWithQuery(<VerificationBanner issueId="iss-1" token="tok" />);
    fireEvent.click(screen.getByRole('button', { name: /Yes, Resolved/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Rating must be between 1 and 5');
    });
  });

  it('surfaces error alert when removing "I Am Affected" fails in AffectedStatus', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: 'Could not remove affected record' }), { status: 500 })
    );

    renderWithQuery(<AffectedStatus issueId="iss-1" token="tok" isAffected />);
    fireEvent.click(screen.getByRole('button', { name: /Remove My Affected Status/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Could not remove affected record');
    });
  });

  it('preserves CommentForm draft on send rejection and surfaces delete errors from useIssueComments', async () => {
    const failingSend = vi.fn().mockRejectedValue(new Error('Comment failed to save'));

    render(
      <CommentForm
        permissions={{ canComment: true, canViewInternalNotes: false }}
        commentError="Comment failed to save"
        onSendComment={failingSend}
      />
    );

    const textarea = screen.getByLabelText('Write a public update') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: 'Unsent draft message' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send update' }));

    await waitFor(() => {
      expect(failingSend).toHaveBeenCalledWith('Unsent draft message', null, false);
    });
    expect(textarea.value).toBe('Unsent draft message');
    expect(screen.getByRole('alert')).toHaveTextContent('Comment failed to save');

    // Also check useIssueComments exposes delete error and clearCommentError
    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (url === '/api/issues/iss-2/comments' && !init?.method) {
        return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
      }
      if (url === '/api/issues/iss-2/comments/c-9' && init?.method === 'DELETE') {
        return Promise.resolve(
          new Response(JSON.stringify({ message: 'Delete forbidden' }), { status: 403 })
        );
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(
      () =>
        useIssueComments({
          issueId: 'iss-2',
          token: 'tok',
          userId: 'stu-1',
          userRole: 'STUDENT',
          userName: 'Sam Student',
        }),
      { wrapper }
    );

    await act(async () => {
      result.current.deleteMutation.mutate('c-9');
    });

    await waitFor(() => {
      expect(result.current.commentError).toBe('Delete forbidden');
    });

    act(() => {
      result.current.clearCommentError();
    });
    await waitFor(() => {
      expect(result.current.commentError).toBeNull();
    });
  });

  it('surfaces fetch, save, and Me Too errors in MyBuildingsWatchCard', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: 'Building watch unavailable' }), { status: 503 })
    );

    renderWithQuery(<MyBuildingsWatchCard />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Building watch unavailable');
    });
    expect(screen.queryByText(/Pin 1–3 buildings/i)).not.toBeInTheDocument();

    // Retry succeeds -> returns 1 building with 1 fault -> failing Me Too surfaces alert
    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (url === '/api/student/building-watch' && !init?.method) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              savedZones: ['Dormitory Block A'],
              availableZones: ['Dormitory Block A'],
              highlightedAdvisories: [],
              buildings: [
                {
                  zone: 'Dormitory Block A',
                  openFaults: [
                    {
                      id: 'iss-bw-1',
                      title: 'Heater broken',
                      category: 'DORMITORY',
                      status: 'REPORTED',
                      priority: 'MEDIUM',
                      location: 'Dormitory Block A, Floor 1',
                      floorLabel: 'Floor 1',
                      roomLabel: null,
                      floorRoomLabel: 'Floor 1',
                      affectedStudentsCount: 2,
                      supportVotesCount: 1,
                      isAffected: false,
                      hasUpvoted: false,
                      createdAt: new Date().toISOString(),
                      updatedAt: new Date().toISOString(),
                      blocker: null,
                    },
                  ],
                  preventiveCheckups: [],
                  advisories: [],
                  verifiedFixes: [],
                  summary: {
                    openCount: 1,
                    blockedCount: 0,
                    criticalHighCount: 0,
                    preventiveCount: 0,
                    advisoryCount: 0,
                    verifiedCount: 0,
                  },
                },
              ],
            }),
            { status: 200 }
          )
        );
      }
      if (url === '/api/issues/iss-bw-1/affected') {
        return Promise.resolve(
          new Response(JSON.stringify({ message: 'Unable to update affected status' }), {
            status: 500,
          })
        );
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });

    fireEvent.click(screen.getByRole('button', { name: /Try again/i }));

    await waitFor(() => {
      expect(screen.getByText('Heater broken')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Me Too/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Unable to update affected status');
    });
  });
});
