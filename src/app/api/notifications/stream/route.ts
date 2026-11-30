import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { notificationEmitter, NotificationPayload } from '@/lib/events';

export const dynamic = 'force-dynamic';
export const maxDuration = 25;

const PING_INTERVAL_MS = 10_000;
const DB_SYNC_INTERVAL_MS = 2_500;
const MAX_STREAM_MS = 20_000;

function parseDateValue(value: string | Date): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

async function resolveInitialCursor(
  req: Request,
  userId: string
): Promise<{ cursorDate: Date; hasExplicitCursor: boolean }> {
  const { searchParams } = new URL(req.url);
  const sinceRaw = searchParams.get('since')?.trim();
  if (sinceRaw) {
    const parsedSince = parseDateValue(sinceRaw);
    if (parsedSince) {
      return { cursorDate: parsedSince, hasExplicitCursor: true };
    }
  }

  const lastEventId = req.headers.get('last-event-id')?.trim();
  if (lastEventId) {
    const parsedHeaderDate = parseDateValue(lastEventId);
    if (parsedHeaderDate) {
      return { cursorDate: parsedHeaderDate, hasExplicitCursor: true };
    }

    try {
      const notifClient = (
        prisma as unknown as {
          notification?: {
            findFirst?: (args: unknown) => Promise<{ createdAt: Date } | null>;
          };
        }
      ).notification;
      if (notifClient?.findFirst) {
        const record = await notifClient.findFirst({
          where: { id: lastEventId, userId },
          select: { createdAt: true },
        });
        if (record?.createdAt) {
          return { cursorDate: record.createdAt, hasExplicitCursor: true };
        }
      }
    } catch {
      // Fall back to current timestamp if cursor lookup fails
    }
  }

  return { cursorDate: new Date(), hasExplicitCursor: false };
}

/**
 * Bounded per-request SSE notification stream.
 * Combines same-instance `notificationEmitter` push delivery (0ms) with a
 * strictly scoped, per-connection PostgreSQL cursor sync so multi-instance
 * serverless deployments (e.g. Vercel) receive real-time alerts reliably
 * without leaking timers or missing events across stream cycles.
 */
export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return new Response('Unauthorized', { status: 401 });
  }

  const { cursorDate: initialCursor, hasExplicitCursor } =
    await resolveInitialCursor(req, user.id);

  const encoder = new TextEncoder();
  let cleanupRef: (() => void) | null = null;

  const stream = new ReadableStream({
    start(controller) {
      let isClosed = false;
      let isSyncing = false;
      let cursorDate = initialCursor;
      const deliveredIds = new Set<string>();

      const enqueue = (chunk: string) => {
        if (isClosed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };

      const sendNotification = (payload: NotificationPayload) => {
        if (payload.userId !== user.id || deliveredIds.has(payload.id)) return;
        if (deliveredIds.size > 500) {
          deliveredIds.clear();
        }
        deliveredIds.add(payload.id);

        const created = parseDateValue(payload.createdAt);
        if (created && created > cursorDate) {
          cursorDate = created;
        }
        const createdIso = created ? created.toISOString() : new Date().toISOString();

        enqueue(
          `id: ${createdIso}\nevent: notification\ndata: ${JSON.stringify(payload)}\n\n`
        );
      };

      const syncFromDatabase = async () => {
        if (isClosed || isSyncing) return;
        isSyncing = true;
        try {
          const notifClient = (
            prisma as unknown as {
              notification?: {
                findMany?: (args: unknown) => Promise<NotificationPayload[]>;
              };
            }
          ).notification;
          if (!notifClient?.findMany) return;

          const missed = await notifClient.findMany({
            where: {
              userId: user.id,
              createdAt: hasExplicitCursor
                ? { gte: cursorDate }
                : { gte: cursorDate },
            },
            orderBy: { createdAt: 'asc' },
            take: 50,
          });
          if (isClosed || !Array.isArray(missed)) return;

          for (const item of missed) {
            sendNotification(item);
          }
        } catch {
          // Transient DB errors retry on next sync tick
        } finally {
          isSyncing = false;
        }
      };

      enqueue(
        `event: connected\ndata: ${JSON.stringify({ userId: user.id, since: cursorDate.toISOString() })}\n\n`
      );

      if (hasExplicitCursor) {
        void syncFromDatabase();
      }

      const pingInterval = setInterval(() => {
        enqueue(': ping\n\n');
      }, PING_INTERVAL_MS);

      const syncInterval = setInterval(() => {
        void syncFromDatabase();
      }, DB_SYNC_INTERVAL_MS);

      const onNotification = (payload: NotificationPayload) => {
        sendNotification(payload);
      };

      notificationEmitter.on('notification:created', onNotification);

      const cleanup = () => {
        if (isClosed) return;
        isClosed = true;
        clearInterval(pingInterval);
        clearInterval(syncInterval);
        clearTimeout(closeTimeout);
        notificationEmitter.off('notification:created', onNotification);
        req.signal.removeEventListener('abort', cleanup);
        try {
          controller.close();
        } catch {
          // Already closed
        }
      };

      cleanupRef = cleanup;

      const closeTimeout = setTimeout(() => {
        enqueue(
          `event: reconnect\ndata: ${JSON.stringify({ reason: 'cycle', since: cursorDate.toISOString() })}\n\n`
        );
        cleanup();
      }, MAX_STREAM_MS);

      req.signal.addEventListener('abort', cleanup);
    },
    cancel() {
      cleanupRef?.();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
