import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AllIssuesPage from '@/app/(portal)/student/issues/page';

const fetchMock = vi.fn();
const pushMock = vi.fn();
let currentSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
  usePathname: () => '/student/issues',
  useSearchParams: () => currentSearchParams,
}));

vi.mock('@/lib/api', () => ({
  fetchWithAuth: (...args: unknown[]) => fetchMock(...args),
}));

vi.mock('@/components/layout/topbar', () => ({
  default: () => <div data-testid="topbar" />,
}));

vi.mock('@/features/issues/components/MyBuildingsWatchCard', () => ({
  MyBuildingsWatchCard: () => <div data-testid="buildings-watch-card" />,
}));

function renderWithQuery(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('Student AllIssuesPage (/student/issues)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentSearchParams = new URLSearchParams();

    fetchMock.mockImplementation((url: string) => {
      if (url.startsWith('/api/issues')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: [
                {
                  id: 'issue-newest-low',
                  title: 'Newest Low Impact Issue',
                  description: 'Reported most recently',
                  category: 'ELECTRICAL',
                  status: 'REPORTED',
                  priority: 'LOW',
                  impactLevel: 'LOW',
                  location: 'Dorm A · Room 101',
                  affectedStudentsCount: 2,
                  supportVotesCount: 1,
                  createdAt: '2026-03-02T10:00:00.000Z',
                  updatedAt: '2026-03-02T10:00:00.000Z',
                },
                {
                  id: 'issue-older-critical',
                  title: 'Older Critical Impact Issue',
                  description: 'Reported earlier with higher impact',
                  category: 'WATER',
                  status: 'ASSIGNED',
                  priority: 'CRITICAL',
                  impactLevel: 'CRITICAL',
                  location: 'Dormitory Block A · Room 204',
                  affectedStudentsCount: 40,
                  supportVotesCount: 18,
                  createdAt: '2026-03-01T10:00:00.000Z',
                  updatedAt: '2026-03-01T10:00:00.000Z',
                },
              ],
              meta: { total: 2, page: 1, limit: 20, totalPages: 1 },
            }),
            { status: 200 }
          )
        );
      }
      if (url === '/api/auth/profile') {
        return Promise.resolve(
          new Response(JSON.stringify({ id: 'stu-1', role: 'STUDENT' }), { status: 200 })
        );
      }
      if (url === '/api/assets' || url === '/api/assets/buildings') {
        return Promise.resolve(
          new Response(JSON.stringify({ buildings: ['Dormitory Block A'], assets: [] }), { status: 200 })
        );
      }
      if (url === '/api/categories') {
        return Promise.resolve(
          new Response(JSON.stringify({ categories: [], reportable: [] }), { status: 200 })
        );
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });
  });

  it('preserves server page ordering instead of re-sorting by impactLevel client-side', async () => {
    renderWithQuery(<AllIssuesPage />);

    await waitFor(() => {
      expect(screen.getByText('Newest Low Impact Issue')).toBeInTheDocument();
    });

    const newestHeading = screen.getByText('Newest Low Impact Issue');
    const olderHeading = screen.getByText('Older Critical Impact Issue');

    // Server returned Newest Low Impact first; client must NOT reorder it behind Critical
    expect(
      newestHeading.compareDocumentPosition(olderHeading) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    // Sort dropdown is shown with Newest First active by default
    const sortTrigger = screen.getByRole('combobox', { name: 'Sort issues' });
    expect(sortTrigger).toHaveTextContent('Newest First');
  });

  it('allows selecting Most Supported sort and updates URL query param', async () => {
    renderWithQuery(<AllIssuesPage />);

    const sortTrigger = await screen.findByRole('combobox', { name: 'Sort issues' });
    fireEvent.click(sortTrigger);

    const mostSupportedOption = await screen.findByRole('option', { name: 'Most Supported' });
    fireEvent.pointerDown(mostSupportedOption);
    fireEvent.mouseDown(mostSupportedOption);
    fireEvent.mouseUp(mostSupportedOption);
    fireEvent.click(mostSupportedOption);

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith('/student/issues?sortBy=supportVotesCount');
    });
  });
});
