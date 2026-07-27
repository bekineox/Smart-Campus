import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import jwt from 'jsonwebtoken';
import { JwtPayload, AuthenticatedUser } from '@/lib/auth';
import { notificationEmitter, NotificationPayload } from '@/lib/events';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-development-only';

export const dynamic = 'force-dynamic';

async function authenticateStreamRequest(req: Request): Promise<AuthenticatedUser | null> {
  const url = new URL(req.url);
  const tokenParam = url.searchParams.get('token');
  const authHeader = req.headers.get('authorization');

  let token: string | null = null;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (tokenParam) {
    token = tokenParam;
  }

  if (!token) return null;

  try {
    const payload = jwt.verify(token, JWT_SECRET) as JwtPayload;
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        departmentId: true,
        isManager: true,
        tokenVersion: true,
      },
    });

    if (!user || user.tokenVersion !== (payload.tokenVersion ?? 0)) {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const user = await authenticateStreamRequest(req);
  if (!user) {
    return new Response('Unauthorized', { status: 401 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      // Send initial connection ACK
      controller.enqueue(
        encoder.encode(`event: connected\ndata: ${JSON.stringify({ userId: user.id })}\n\n`)
      );

      // Periodic ping interval to keep connection alive
      const pingInterval = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(': ping\n\n'));
        } catch {
          clearInterval(pingInterval);
        }
      }, 15000);

      // Notification listener callback
      const onNotification = (payload: NotificationPayload) => {
        if (payload.userId === user.id) {
          try {
            controller.enqueue(
              encoder.encode(`event: notification\ndata: ${JSON.stringify(payload)}\n\n`)
            );
          } catch {
            // Controller closed
          }
        }
      };

      notificationEmitter.on('notification:created', onNotification);

      // Clean up when client disconnects
      req.signal.addEventListener('abort', () => {
        clearInterval(pingInterval);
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
