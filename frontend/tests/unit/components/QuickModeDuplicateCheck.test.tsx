import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CreateIssuePage from '@/app/(portal)/student/report-issue/page';

const fetchMock = vi.fn();
const pushMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams('quick=1'),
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

function renderWithQuery(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('15-Second Quick Report duplicate detection', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (url === '/api/categories') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              categories: [{ value: 'DORMITORY', label: 'Dormitory', emoji: '🛏️' }],
              reportable: [{ value: 'DORMITORY', label: 'Dormitory', emoji: '🛏️' }],
            }),
            { status: 200 }
          )
        );
      }
      if (url.startsWith('/api/issues/duplicates')) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: 'dup-1',
                title: 'Broken lock in Dormitory Block A',
                status: 'IN_PROGRESS',
                location: 'Dormitory Block A · Room 204',
                supportVotesCount: 4,
                affectedStudentsCount: 8,
                hasUpvoted: false,
                duplicateScore: 86,
                duplicateReasons: ['similar title', 'similar location'],
              },
            ]),
            { status: 200 }
          )
        );
      }
      if (url === '/api/issues/dup-1/upvote' && init?.method === 'POST') {
        return Promise.resolve(new Response(JSON.stringify({ status: 'added' }), { status: 200 }));
      }
      if (url === '/api/issues' && init?.method === 'POST') {
        return Promise.resolve(new Response(JSON.stringify({ id: 'new-1' }), { status: 201 }));
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });
  });

  it('checks duplicates before creating in quick mode, surfaces matching issues, and allows supporting or submitting anyway', async () => {
    renderWithQuery(<CreateIssuePage />);

    expect(screen.getByText('15-Second Quick Report')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('1. Asset & Location'), {
      target: { value: 'Dormitory Block A · Room 204' },
    });

    // Tap a quick symptom chip so title & description are populated immediately
    fireEvent.click(screen.getByRole('button', { name: /Broken lock/i }));

    // Immediately click submit before debounce finishes — submit-time duplicate guard intercepts!
    fireEvent.click(screen.getByRole('button', { name: /Submit Report Now/i }));

    await waitFor(() => {
      expect(screen.getByText('Broken lock in Dormitory Block A')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Submit New Report Anyway/i })).toBeInTheDocument();
    });

    // Must not have POSTed a duplicate issue yet
    expect(fetchMock).not.toHaveBeenCalledWith(
      '/api/issues',
      expect.objectContaining({ method: 'POST' })
    );

    // Student can choose to support the existing issue instead
    fireEvent.click(screen.getByRole('button', { name: /Support existing issue instead/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/issues/dup-1/upvote',
        expect.objectContaining({ method: 'POST' })
      );
      expect(pushMock).toHaveBeenCalledWith('/student/issues/dup-1');
    });
  });
});
