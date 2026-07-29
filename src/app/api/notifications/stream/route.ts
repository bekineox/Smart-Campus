import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { notificationEmitter, NotificationPayload } from '@/lib/events';

export const dynamic = 'force-dynamic';

const DB_POLL_INTERVAL_MS = 5000;
const PING_INTERVAL_MS = 15000;

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return new Response('Unauthorized', { status: 401 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      let isClosed = false;
      let lastSeenAt = new Date();
      const deliveredIds = new Set<string>();

      const enqueue = (chunk: string) => {
        if (isClosed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          isClosed = true;
        }
      };

      const sendNotification = (payload: NotificationPayload) => {
        if (payload.userId !== user.id || deliveredIds.has(payload.id)) return;
        deliveredIds.add(payload.id);
        const createdAt = payload.createdAt ? new Date(payload.createdAt) : null;
        if (createdAt && !Number.isNaN(createdAt.getTime()) && createdAt > lastSeenAt) {
          lastSeenAt = createdAt;
        }
        enqueue(`event: notification\ndata: ${JSON.stringify(payload)}\n\n`);
      };

      enqueue(`event: connected\ndata: ${JSON.stringify({ userId: user.id })}\n\n`);

      const pollForCrossInstanceNotifications = async () => {
        if (isClosed) return;
        try {
          const pollSince = new Date(lastSeenAt.getTime() - 2000);
          const notifications = await prisma.notification.findMany({
            where: {
              userId: user.id,
              createdAt: { gt: pollSince },
            },
            orderBy: { createdAt: 'asc' },
            take: 25,
          });

          for (const notification of notifications) {
            sendNotification(notification);
          }
        } catch {
          // Keep SSE alive even if a single database poll fails.
        }
      };

      const pingInterval = setInterval(() => {
        enqueue(': ping\n\n');
      }, PING_INTERVAL_MS);

      const pollInterval = setInterval(() => {
        void pollForCrossInstanceNotifications();
      }, DB_POLL_INTERVAL_MS);

      const onNotification = (payload: NotificationPayload) => {
        sendNotification(payload);
      };

      notificationEmitter.on('notification:created', onNotification);

      req.signal.addEventListener('abort', () => {
        isClosed = true;
        clearInterval(pingInterval);
        clearInterval(pollInterval);
        notificationEmitter.off('notification:created', onNotification);
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
