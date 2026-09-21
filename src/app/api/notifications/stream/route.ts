import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { notificationEmitter, NotificationPayload } from '@/lib/events';

export const dynamic = 'force-dynamic';

const DB_POLL_INTERVAL_MS = 5000;
const PING_INTERVAL_MS = 15000;

let connectedClients = 0;
let globalLastSeenAt = new Date();
let globalPollInterval: NodeJS.Timeout | null = null;
let isPolling = false;

const startGlobalPolling = () => {
  if (globalPollInterval) return;
  globalLastSeenAt = new Date();
  globalPollInterval = setInterval(async () => {
    if (connectedClients === 0) {
      clearInterval(globalPollInterval!);
      globalPollInterval = null;
      return;
    }
    if (isPolling) return;
    isPolling = true;

    try {
      // Use a smaller overlap and larger take to avoid stuck cursors under load
      const pollSince = new Date(globalLastSeenAt.getTime() - 1000);
      const notifications = await prisma.notification.findMany({
        where: { createdAt: { gt: pollSince } },
        orderBy: { createdAt: 'asc' },
        take: 2000,
      });
      for (let i = 0; i < notifications.length; i += 100) {
        const chunk = notifications.slice(i, i + 100);
        for (const notification of chunk) {
          if (notification.createdAt > globalLastSeenAt) {
            globalLastSeenAt = notification.createdAt;
          }
          notificationEmitter.emit('notification:created', notification);
        }
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    } catch {
      // Ignore
    } finally {
      isPolling = false;
    }
  }, DB_POLL_INTERVAL_MS);
};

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

      connectedClients++;
      if (connectedClients === 1) {
        startGlobalPolling();
      }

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

      const pingInterval = setInterval(() => {
        enqueue(': ping\n\n');
      }, PING_INTERVAL_MS);

      const onNotification = (payload: NotificationPayload) => {
        sendNotification(payload);
      };

      notificationEmitter.on('notification:created', onNotification);

      req.signal.addEventListener('abort', () => {
        isClosed = true;
        clearInterval(pingInterval);
        notificationEmitter.off('notification:created', onNotification);

        connectedClients--;
        if (connectedClients === 0 && globalPollInterval) {
          clearInterval(globalPollInterval);
          globalPollInterval = null;
        }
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
