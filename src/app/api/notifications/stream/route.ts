import { getAuthUser } from '@/lib/auth';
import { notificationEmitter, NotificationPayload } from '@/lib/events';

export const dynamic = 'force-dynamic';
export const maxDuration = 25;

const PING_INTERVAL_MS = 10000;
const MAX_STREAM_MS = 20000;

/**
 * Bounded per-request SSE stream for same-instance notifications.
 * Intentionally avoids global DB polling intervals so serverless instances
 * (e.g. Vercel) never leak timers across invocations; clients primarily sync
 * via cursor-based polling on `/api/notifications?since=...`.
 */
export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return new Response('Unauthorized', { status: 401 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      let isClosed = false;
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

      const cleanup = () => {
        if (isClosed) return;
        isClosed = true;
        clearInterval(pingInterval);
        clearTimeout(closeTimeout);
        notificationEmitter.off('notification:created', onNotification);
        try {
          controller.close();
        } catch {
          // Already closed
        }
      };

      const closeTimeout = setTimeout(() => {
        enqueue(`event: reconnect\ndata: ${JSON.stringify({ reason: 'cycle' })}\n\n`);
        cleanup();
      }, MAX_STREAM_MS);

      req.signal.addEventListener('abort', cleanup);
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
