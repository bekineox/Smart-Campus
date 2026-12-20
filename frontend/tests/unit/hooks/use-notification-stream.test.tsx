import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNotificationStream } from '@/features/notifications/hooks/use-notification-stream';

const fetchMock = vi.fn();

vi.mock('@/lib/api', () => ({
  fetchWithAuth: (...args: unknown[]) => fetchMock(...args),
}));

class MockEventSource {
  static instances: MockEventSource[] = [];
  url: string;
  withCredentials: boolean;
  readyState = 0;
  listeners = new Map<string, Array<(event: MessageEvent<string>) => void>>();
  onerror: ((ev: Event) => void) | null = null;
  closed = false;

  constructor(url: string, init?: EventSourceInit) {
    this.url = url;
    this.withCredentials = Boolean(init?.withCredentials);
    MockEventSource.instances.push(this);
  }

  addEventListener(type: string, listener: (event: MessageEvent<string>) => void) {
    const list = this.listeners.get(type) ?? [];
    list.push(listener);
    this.listeners.set(type, list);
  }

  emit(type: string, data: unknown) {
    if (type === 'connected') {
      this.readyState = 1;
    }
    const event = { data: JSON.stringify(data) } as MessageEvent<string>;
    for (const listener of this.listeners.get(type) ?? []) {
      listener(event);
    }
  }

  close() {
    this.closed = true;
    this.readyState = 2;
  }
}

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

describe('useNotificationStream', () => {
  const originalEventSource = globalThis.EventSource;

  beforeEach(() => {
    vi.clearAllMocks();
    MockEventSource.instances = [];
    localStorage.setItem('token', '__smart_campus_cookie_auth__');
    Object.defineProperty(globalThis, 'EventSource', {
      configurable: true,
      writable: true,
      value: MockEventSource,
    });
  });

  afterEach(() => {
    localStorage.removeItem('token');
    Object.defineProperty(globalThis, 'EventSource', {
      configurable: true,
      writable: true,
      value: originalEventSource,
    });
  });

  it('connects to SSE /api/notifications/stream, delivers toast callback, and updates cache', () => {
    const onNew = vi.fn();
    const { client, wrapper } = createWrapper();

    renderHook(() => useNotificationStream(onNew), { wrapper });

    expect(MockEventSource.instances).toHaveLength(1);
    const es = MockEventSource.instances[0];
    expect(es.url).toMatch(/^\/api\/notifications\/stream\?since=/);
    expect(es.withCredentials).toBe(true);

    act(() => {
      es.emit('connected', { userId: 'u1' });
      es.emit('notification', {
        id: 'n-1',
        userId: 'u1',
        message: 'Technician assigned',
        read: false,
        issueId: 'iss-1',
        createdAt: '2026-12-01T00:10:00.000Z',
      });
    });

    expect(onNew).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'n-1', message: 'Technician assigned' })
    );
    expect(client.getQueryData(['notifications'])).toEqual([
      expect.objectContaining({ id: 'n-1' }),
    ]);
  });

  it('falls back cleanly to cursor polling when EventSource errors', async () => {
    vi.useFakeTimers();
    try {
      fetchMock.mockResolvedValue(
        new Response(
          JSON.stringify([
            {
              id: 'n-poll-1',
              userId: 'u1',
              message: 'Fallback delivery',
              read: false,
              issueId: null,
              createdAt: '2026-12-01T00:11:00.000Z',
            },
          ]),
          { status: 200 }
        )
      );

      const onNew = vi.fn();
      const { wrapper } = createWrapper();
      renderHook(() => useNotificationStream(onNew), { wrapper });

      const es = MockEventSource.instances[0];
      act(() => {
        es.onerror?.(new Event('error'));
      });
      expect(es.closed).toBe(true);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(10_100);
      });

      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringMatching(/^\/api\/notifications\?since=/),
        { credentials: 'include' }
      );
      expect(onNew).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'n-poll-1' })
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps healthy live SSE open on window focus and reconnects only after closing', () => {
    const { wrapper } = createWrapper();
    renderHook(() => useNotificationStream(), { wrapper });

    expect(MockEventSource.instances).toHaveLength(1);
    const first = MockEventSource.instances[0];
    act(() => {
      first.emit('connected', { userId: 'u1' });
    });

    // Focus while stream is OPEN should not tear down or reopen SSE
    act(() => {
      window.dispatchEvent(new Event('focus'));
    });
    expect(first.closed).toBe(false);
    expect(MockEventSource.instances).toHaveLength(1);
    expect(fetchMock).not.toHaveBeenCalled();

    // Once stream closes, focus should reconnect
    act(() => {
      first.close();
      window.dispatchEvent(new Event('focus'));
    });
    expect(MockEventSource.instances).toHaveLength(2);
  });

  it('uses FIFO eviction at 500 IDs instead of clearing recent notification IDs', () => {
    const onNew = vi.fn();
    const { wrapper } = createWrapper();
    renderHook(() => useNotificationStream(onNew), { wrapper });

    const es = MockEventSource.instances[0];
    act(() => {
      es.emit('connected', { userId: 'u1' });
      for (let i = 0; i < 505; i += 1) {
        es.emit('notification', {
          id: `n-${i}`,
          userId: 'u1',
          message: `Msg ${i}`,
          read: false,
          issueId: null,
          createdAt: '2026-12-01T00:10:00.000Z',
        });
      }
      // Recent ID (504) must still be deduplicated; oldest evicted ID (0) is accepted again
      es.emit('notification', {
        id: 'n-504',
        userId: 'u1',
        message: 'Duplicate recent',
        read: false,
        issueId: null,
        createdAt: '2026-12-01T00:10:00.000Z',
      });
      es.emit('notification', {
        id: 'n-0',
        userId: 'u1',
        message: 'Evicted oldest',
        read: false,
        issueId: null,
        createdAt: '2026-12-01T00:10:00.000Z',
      });
    });

    expect(onNew).toHaveBeenCalledTimes(506);
    expect(onNew).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 'n-0', message: 'Evicted oldest' })
    );
  });

  it('uses exponential backoff with jitter on repeated SSE errors and resets after connect', async () => {
    vi.useFakeTimers();
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.5); // jitterFactor = 1.0
    try {
      const { wrapper } = createWrapper();
      renderHook(() => useNotificationStream(), { wrapper });

      expect(MockEventSource.instances).toHaveLength(1);

      // 1st error -> retry after ~2s
      act(() => {
        MockEventSource.instances[0].onerror?.(new Event('error'));
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1_900);
      });
      expect(MockEventSource.instances).toHaveLength(1);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(200);
      });
      expect(MockEventSource.instances).toHaveLength(2);

      // 2nd consecutive error -> retry after ~4s
      act(() => {
        MockEventSource.instances[1].onerror?.(new Event('error'));
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(3_500);
      });
      expect(MockEventSource.instances).toHaveLength(2);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(600);
      });
      expect(MockEventSource.instances).toHaveLength(3);

      // Successful connect resets backoff back to ~2s
      act(() => {
        MockEventSource.instances[2].emit('connected', { userId: 'u1' });
        MockEventSource.instances[2].onerror?.(new Event('error'));
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2_100);
      });
      expect(MockEventSource.instances).toHaveLength(4);
    } finally {
      randomSpy.mockRestore();
      vi.useRealTimers();
    }
  });

  it('preserves paginated { data, meta } cache shape when receiving live notifications', () => {
    const { client, wrapper } = createWrapper();
    client.setQueryData(['notifications'], {
      data: [
        {
          id: 'old-1',
          userId: 'u1',
          message: 'Existing notification',
          read: false,
          issueId: null,
          createdAt: '2026-12-01T00:05:00.000Z',
        },
      ],
      meta: {
        total: 1,
        unreadCount: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      },
    });

    const invalidateSpy = vi.spyOn(client, 'invalidateQueries');
    renderHook(() => useNotificationStream(), { wrapper });

    const es = MockEventSource.instances[0];
    act(() => {
      es.emit('connected', { userId: 'u1' });
      es.emit('notification', {
        id: 'new-1',
        userId: 'u1',
        message: 'Live update',
        read: false,
        issueId: null,
        createdAt: '2026-12-01T00:10:00.000Z',
      });
    });

    expect(client.getQueryData(['notifications'])).toEqual({
      data: [
        expect.objectContaining({ id: 'new-1' }),
        expect.objectContaining({ id: 'old-1' }),
      ],
      meta: {
        total: 2,
        unreadCount: 2,
        page: 1,
        limit: 20,
        totalPages: 1,
      },
    });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['notifications', 'paginated'] });
  });
});
