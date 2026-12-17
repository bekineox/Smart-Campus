import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/providers/toast-provider';
import { useIssueDetail } from '@/features/issues/hooks/use-issue-detail';
import { useUpvoteIssue } from '@/features/issues/hooks/use-upvote-issue';
import type { IssueDetailData } from '@/features/issues/components/detail/types';

const fetchMock = vi.fn();

vi.mock('@/lib/api', () => ({
  fetchWithAuth: (...args: unknown[]) => fetchMock(...args),
}));

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function createWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={client}>
        <ToastProvider>{children}</ToastProvider>
      </QueryClientProvider>
    );
  };
}

const seedIssue: IssueDetailData = {
  id: 'issue-1',
  title: 'Hallway light flickering',
  description: 'The ceiling light in hallway B flickers all evening.',
  category: 'ELECTRICITY',
  status: 'REPORTED',
  priority: 'HIGH',
  location: 'Science Building, Floor 2',
  affectedStudentsCount: 3,
  impactLevel: 'MEDIUM',
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
  author: { name: 'Student Reporter', email: 'student@campus.edu' },
  assignedDepartmentId: null,
  assignedDepartment: null,
  assignedStaffId: null,
  assignedStaff: null,
};

describe('Optimistic issue mutations with toast feedback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('optimistically updates status, keeps the optimistic value while pending, and shows a success toast', async () => {
    const pendingStatus = deferred<Response>();
    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (url === '/api/auth/departments') {
        return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
      }
      if (url === '/api/auth/profile') {
        return Promise.resolve(
          new Response(JSON.stringify({ id: 'admin-1', name: 'Admin', role: 'ADMIN' }), {
            status: 200,
          }),
        );
      }
      if (url === '/api/issues/issue-1' && (!init?.method || init.method === 'GET')) {
        return Promise.resolve(new Response(JSON.stringify(seedIssue), { status: 200 }));
      }
      if (url === '/api/issues/issue-1/status' && init?.method === 'PATCH') {
        return pendingStatus.promise;
      }
      return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useIssueDetail('issue-1', 'token-1'), {
      wrapper: createWrapper(client),
    });

    await waitFor(() => {
      expect(result.current.issue?.id).toBe('issue-1');
    });

    act(() => {
      result.current.updateStatusMutation.mutate('IN_PROGRESS');
    });

    await waitFor(() => {
      expect(
        client.getQueryData<IssueDetailData>(['department-issue', 'issue-1'])?.status,
      ).toBe('IN_PROGRESS');
    });

    await act(async () => {
      pendingStatus.resolve(
        new Response(JSON.stringify({ ...seedIssue, status: 'IN_PROGRESS' }), { status: 200 }),
      );
      await pendingStatus.promise;
    });

    expect(await screen.findByText('Status updated to in progress')).toBeInTheDocument();
  });

  it('rolls back the optimistic status and surfaces an error toast when the server rejects it', async () => {
    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (url === '/api/auth/departments') {
        return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
      }
      if (url === '/api/auth/profile') {
        return Promise.resolve(
          new Response(JSON.stringify({ id: 'admin-1', name: 'Admin', role: 'ADMIN' }), {
            status: 200,
          }),
        );
      }
      if (url === '/api/issues/issue-1' && (!init?.method || init.method === 'GET')) {
        return Promise.resolve(new Response(JSON.stringify(seedIssue), { status: 200 }));
      }
      if (url === '/api/issues/issue-1/status' && init?.method === 'PATCH') {
        return Promise.resolve(
          new Response(JSON.stringify({ message: 'Status transition blocked' }), { status: 400 }),
        );
      }
      return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useIssueDetail('issue-1', 'token-1'), {
      wrapper: createWrapper(client),
    });

    await waitFor(() => {
      expect(result.current.issue?.id).toBe('issue-1');
    });

    act(() => {
      result.current.updateStatusMutation.mutate('IN_PROGRESS');
    });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Status transition blocked');
    await waitFor(() => {
      expect(
        client.getQueryData<IssueDetailData>(['department-issue', 'issue-1'])?.status,
      ).toBe('REPORTED');
    });
  });

  it('optimistically assigns staff before the PATCH resolves and shows a success toast', async () => {
    const pendingAssign = deferred<Response>();
    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (url === '/api/auth/departments') {
        return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
      }
      if (url === '/api/auth/profile') {
        return Promise.resolve(
          new Response(JSON.stringify({ id: 'admin-1', name: 'Admin', role: 'ADMIN' }), {
            status: 200,
          }),
        );
      }
      if (url === '/api/issues/issue-1' && (!init?.method || init.method === 'GET')) {
        return Promise.resolve(new Response(JSON.stringify(seedIssue), { status: 200 }));
      }
      if (url === '/api/issues/issue-1' && init?.method === 'PATCH') {
        return pendingAssign.promise;
      }
      return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useIssueDetail('issue-1', 'token-1'), {
      wrapper: createWrapper(client),
    });

    await waitFor(() => {
      expect(result.current.issue?.id).toBe('issue-1');
    });

    act(() => {
      result.current.assignStaffMutation.mutate('staff-9');
    });

    await waitFor(() => {
      expect(
        client.getQueryData<IssueDetailData>(['department-issue', 'issue-1'])?.assignedStaffId,
      ).toBe('staff-9');
    });

    await act(async () => {
      pendingAssign.resolve(new Response(JSON.stringify({ ...seedIssue, assignedStaffId: 'staff-9' }), { status: 200 }));
      await pendingAssign.promise;
    });

    expect(await screen.findByText('Staff assignment updated')).toBeInTheDocument();
  });

  it('optimistically toggles an upvote and rolls back both detail and impact caches on failure', async () => {
    const pendingVote = deferred<Response>();
    fetchMock.mockImplementation(() => pendingVote.promise);

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(['issue', 'issue-1'], {
      supportVotesCount: 2,
      hasUpvoted: false,
      _count: { upvotes: 2 },
      upvotes: [],
    });
    client.setQueryData(['issue-impact', 'issue-1'], {
      supportVotesCount: 2,
    });

    const { result } = renderHook(() => useUpvoteIssue(), {
      wrapper: createWrapper(client),
    });

    act(() => {
      result.current.mutate('issue-1');
    });

    await waitFor(() => {
      expect(client.getQueryData<{ supportVotesCount?: number; hasUpvoted?: boolean }>(['issue', 'issue-1'])).toMatchObject({
        supportVotesCount: 3,
        hasUpvoted: true,
      });
    });
    expect(
      client.getQueryData<{ supportVotesCount?: number }>(['issue-impact', 'issue-1'])?.supportVotesCount,
    ).toBe(3);

    await act(async () => {
      pendingVote.resolve(
        new Response(JSON.stringify({ message: 'Upvote limit reached' }), { status: 429 }),
      );
      await pendingVote.promise;
    });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Upvote limit reached');

    await waitFor(() => {
      expect(client.getQueryData(['issue', 'issue-1'])).toMatchObject({
        supportVotesCount: 2,
        hasUpvoted: false,
      });
    });
    expect(
      client.getQueryData<{ supportVotesCount?: number }>(['issue-impact', 'issue-1'])?.supportVotesCount,
    ).toBe(2);
  });
});
