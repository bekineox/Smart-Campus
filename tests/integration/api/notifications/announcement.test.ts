import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '@/app/api/notifications/announcement/route';
import { NextRequest } from 'next/server';

const { getAuthUser, prismaUserFindMany, prismaNotificationCreateManyAndReturn, createAuditLog, notificationEmitterEmit } = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  prismaUserFindMany: vi.fn(),
  prismaNotificationCreateManyAndReturn: vi.fn(),
  createAuditLog: vi.fn(),
  notificationEmitterEmit: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findMany: prismaUserFindMany,
    },
    notification: {
      createManyAndReturn: prismaNotificationCreateManyAndReturn,
    },
  },
}));

vi.mock('@/lib/audit', () => ({
  createAuditLog,
}));

vi.mock('@/lib/events', () => ({
  notificationEmitter: {
    emit: notificationEmitterEmit,
  },
}));

describe('announcement api', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('POST /api/notifications/announcement', () => {
    it('returns 403 if user is not authenticated', async () => {
      getAuthUser.mockResolvedValue(null);

      const req = new NextRequest('http://localhost/api/notifications/announcement', {
        method: 'POST',
        body: JSON.stringify({ message: 'Hello World' }),
      });

      const res = await POST(req);
      expect(res.status).toBe(403);
      const json = await res.json();
      expect(json.message).toBe('Forbidden');
    });

    it('returns 403 if user is not an ADMIN', async () => {
      getAuthUser.mockResolvedValue({ role: 'STUDENT' });

      const req = new NextRequest('http://localhost/api/notifications/announcement', {
        method: 'POST',
        body: JSON.stringify({ message: 'Hello World' }),
      });

      const res = await POST(req);
      expect(res.status).toBe(403);
      const json = await res.json();
      expect(json.message).toBe('Forbidden');
    });

    it('returns 400 if validation fails (message too short)', async () => {
      getAuthUser.mockResolvedValue({ role: 'ADMIN' });

      const req = new NextRequest('http://localhost/api/notifications/announcement', {
        method: 'POST',
        body: JSON.stringify({ message: 'hi' }),
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.message).toBe('Validation failed');
    });

    it('returns 201 and creates announcements successfully', async () => {
      getAuthUser.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });

      prismaUserFindMany.mockResolvedValue([
        { id: 'user-1' },
        { id: 'user-2' }
      ]);

      prismaNotificationCreateManyAndReturn.mockResolvedValue([
        { id: 'notif-1', userId: 'user-1', message: 'Hello Campus!' },
        { id: 'notif-2', userId: 'user-2', message: 'Hello Campus!' }
      ]);

      const req = new NextRequest('http://localhost/api/notifications/announcement', {
        method: 'POST',
        body: JSON.stringify({ message: 'Hello Campus!' }),
      });

      const res = await POST(req);
      expect(res.status).toBe(201);

      const json = await res.json();
      expect(json.count).toBe(2);

      expect(prismaUserFindMany).toHaveBeenCalledWith({ select: { id: true } });
      expect(prismaNotificationCreateManyAndReturn).toHaveBeenCalledWith({
        data: [
          { userId: 'user-1', message: 'Hello Campus!' },
          { userId: 'user-2', message: 'Hello Campus!' },
        ]
      });

      expect(notificationEmitterEmit).toHaveBeenCalledTimes(2);
      expect(notificationEmitterEmit).toHaveBeenNthCalledWith(1, 'notification:created', { id: 'notif-1', userId: 'user-1', message: 'Hello Campus!' });
      expect(notificationEmitterEmit).toHaveBeenNthCalledWith(2, 'notification:created', { id: 'notif-2', userId: 'user-2', message: 'Hello Campus!' });

      expect(createAuditLog).toHaveBeenCalledWith(expect.objectContaining({
        actor: { id: 'admin-1', role: 'ADMIN' },
        action: 'admin.announcement.create',
        targetType: 'Announcement',
        metadata: {
          recipients: 2,
          messagePreview: 'Hello Campus!',
        }
      }));
    });

    it('returns 500 if an error occurs during creation', async () => {
      getAuthUser.mockResolvedValue({ role: 'ADMIN' });
      prismaUserFindMany.mockRejectedValue(new Error('DB Error'));

      const req = new NextRequest('http://localhost/api/notifications/announcement', {
        method: 'POST',
        body: JSON.stringify({ message: 'Hello Campus!' }),
      });

      const res = await POST(req);
      expect(res.status).toBe(500);
      const json = await res.json();
      expect(json.message).toBe('Failed to create announcement');
    });
  });
});
