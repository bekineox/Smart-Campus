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
    const event = { data: JSON.stringify(data) } as MessageEvent<string>;
    for (const listener of this.listeners.get(type) ?? []) {
      listener(event);
    }
  }

  close() {
    this.closed = true;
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
});
