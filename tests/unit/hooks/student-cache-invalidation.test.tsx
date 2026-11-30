import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useUpvoteIssue } from '@/features/issues/hooks/use-upvote-issue';
import { useCreateIssue } from '@/features/issues/hooks/useCreateIssue';

const fetchMock = vi.fn();
const pushMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/api', () => ({
  fetchWithAuth: (...args: unknown[]) => fetchMock(...args),
}));

function createTestWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const invalidateSpy = vi.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, invalidateSpy, wrapper };
}

describe('Student issue React Query cache invalidation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ status: 'added' }), { status: 200 }));
  });

  it('useUpvoteIssue invalidates issues, student-dashboard, student-building-watch, and issue detail caches', async () => {
    const { invalidateSpy, wrapper } = createTestWrapper();
    const { result } = renderHook(() => useUpvoteIssue(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync('iss-42');
    });

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['issues'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['student-dashboard'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['student-building-watch'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['issue', 'iss-42'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['issue-impact', 'iss-42'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['issue-breakdown', 'iss-42'] });
  });

  it('useCreateIssue invalidates dashboard, issues, and building-watch caches after creating a report', async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ id: 'new-1' }), { status: 201 }));
    const { invalidateSpy, wrapper } = createTestWrapper();
    const { result } = renderHook(() => useCreateIssue(), { wrapper });

    act(() => {
      result.current.actions.setTitle('Leaking sink in Science Building');
      result.current.actions.setDescription('Water is pooling near Lab 204 entrance.');
      result.current.actions.setLocation('Science Building, Floor 2');
    });

    await act(async () => {
      await result.current.actions.handleSubmit();
    });

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['issues'] });
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['student-dashboard'] });
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['student-building-watch'] });
      expect(pushMock).toHaveBeenCalledWith('/student/dashboard');
    });
  });

  it('supportDuplicate sends single ensure+affected request and invalidates cross-screen caches', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ status: 'already_added', affectedStatus: 'added' }), { status: 200 })
    );
    const { invalidateSpy, wrapper } = createTestWrapper();
    const { result } = renderHook(() => useCreateIssue(), { wrapper });

    act(() => {
      result.current.actions.setLocation('Dormitory Block A, Floor 2');
    });

    await act(async () => {
      await result.current.actions.supportDuplicate('dup-99');
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/api/issues/dup-99/upvote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'ensure',
        markAffected: true,
        building: 'Dormitory Block A',
        floor: 'Floor 2',
      }),
    });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['issues'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['student-dashboard'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['student-building-watch'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['issue', 'dup-99'] });
    expect(pushMock).toHaveBeenCalledWith('/student/issues/dup-99');
  });
});
