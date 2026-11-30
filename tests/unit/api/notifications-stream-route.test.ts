// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  notificationFindMany: vi.fn(),
  notificationFindFirst: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    notification: {
      findMany: mocks.notificationFindMany,
      findFirst: mocks.notificationFindFirst,
    },
  },
}));

import { GET } from '@/app/api/notifications/stream/route';
import { notificationEmitter } from '@/lib/events';

async function readChunksUntil(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  predicate: (text: string) => boolean,
  maxReads = 8
): Promise<string> {
  const decoder = new TextDecoder();
  let output = '';
  for (let i = 0; i < maxReads; i++) {
    const { value, done } = await reader.read();
    if (done) break;
    output += decoder.decode(value, { stream: true });
    if (predicate(output)) break;
  }
  return output;
}

describe('GET /api/notifications/stream', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    mocks.getAuthUser.mockResolvedValue({ id: 'user-1', role: 'STUDENT' });
    mocks.notificationFindMany.mockResolvedValue([]);
    mocks.notificationFindFirst.mockResolvedValue(null);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns 401 when unauthenticated', async () => {
    mocks.getAuthUser.mockResolvedValue(null);
    const res = await GET(new Request('http://localhost/api/notifications/stream'));
    expect(res.status).toBe(401);
  });

  it('catches up missed cross-instance notifications via ?since= cursor and deduplicates same-instance events', async () => {
    const sinceIso = '2026-12-01T00:00:00.000Z';
    const crossInstanceNotification = {
      id: 'notif-remote-1',
      userId: 'user-1',
      message: 'Your issue was assigned to Electrical Department',
      read: false,
      issueId: 'iss-1',
      createdAt: new Date('2026-12-01T00:00:02.000Z'),
    };
    mocks.notificationFindMany.mockResolvedValueOnce([crossInstanceNotification]);

    const controller = new AbortController();
    const res = await GET(
      new Request(`http://localhost/api/notifications/stream?since=${encodeURIComponent(sinceIso)}`, {
        signal: controller.signal,
      })
    );

    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('text/event-stream');

    const reader = res.body!.getReader();
    const text = await readChunksUntil(reader, (acc) => acc.includes('notif-remote-1'));

    expect(text).toContain('event: connected');
    expect(text).toContain('id: 2026-12-01T00:00:02.000Z');
    expect(text).toContain('event: notification');
    expect(text).toContain('notif-remote-1');
    expect(mocks.notificationFindMany).toHaveBeenCalledWith({
      where: {
        userId: 'user-1',
        createdAt: { gte: new Date(sinceIso) },
      },
      orderBy: { createdAt: 'asc' },
      take: 50,
    });

    // Duplicate same-instance emit for notif-remote-1 must be suppressed, while a fresh one pushes at 0ms
    notificationEmitter.emit('notification:created', crossInstanceNotification);
    notificationEmitter.emit('notification:created', {
      id: 'notif-local-2',
      userId: 'user-1',
      message: 'Local instant push',
      read: false,
      issueId: 'iss-2',
      createdAt: new Date('2026-12-01T00:00:03.000Z'),
    });

    const nextText = await readChunksUntil(reader, (acc) => acc.includes('notif-local-2'));
    expect(nextText).toContain('notif-local-2');
    expect(nextText).not.toContain('notif-remote-1');

    const listenersBeforeAbort = notificationEmitter.listenerCount('notification:created');
    controller.abort();
    await reader.cancel().catch(() => {});
    expect(notificationEmitter.listenerCount('notification:created')).toBeLessThan(
      listenersBeforeAbort
    );
  });

  it('delivers cross-instance DB notifications created mid-stream on periodic sync tick', async () => {
    const controller = new AbortController();
    const res = await GET(
      new Request('http://localhost/api/notifications/stream', {
        signal: controller.signal,
      })
    );
    const reader = res.body!.getReader();

    const initial = await readChunksUntil(reader, (acc) => acc.includes('event: connected'));
    expect(initial).toContain('event: connected');

    mocks.notificationFindMany.mockResolvedValueOnce([
      {
        id: 'notif-other-lambda',
        userId: 'user-1',
        message: 'Resolved by another serverless instance',
        read: false,
        issueId: 'iss-9',
        createdAt: new Date(),
      },
    ]);

    await vi.advanceTimersByTimeAsync(2_600);

    const streamed = await readChunksUntil(reader, (acc) => acc.includes('notif-other-lambda'));
    expect(streamed).toContain('notif-other-lambda');

    controller.abort();
    await reader.cancel().catch(() => {});
  });
});
