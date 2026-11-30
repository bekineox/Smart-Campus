import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  notificationFindMany: vi.fn(),
  notificationFindUnique: vi.fn(),
  notificationCount: vi.fn(),
  notificationCreate: vi.fn(),
  notificationUpdateMany: vi.fn(),
  notificationDelete: vi.fn(),
  notificationDeleteMany: vi.fn(),
  auditLogFindFirst: vi.fn(),
  auditLogCreate: vi.fn(),
  userFindUnique: vi.fn(),
  emit: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
  getClientIp: vi.fn().mockReturnValue('127.0.0.1'),
}));

vi.mock('@/lib/events', () => ({
  notificationEmitter: { emit: mocks.emit },
}));

vi.mock('@/lib/password-reset', () => ({
  hasUserConfiguredPassword: vi.fn().mockResolvedValue(true),
}));

vi.mock('@/features/issues/services/building-watch.service', () => ({
  getStudentSavedZones: vi.fn().mockResolvedValue([]),
  setStudentSavedZones: vi.fn().mockResolvedValue([]),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    notification: {
      findMany: mocks.notificationFindMany,
      findUnique: mocks.notificationFindUnique,
      count: mocks.notificationCount,
      create: mocks.notificationCreate,
      updateMany: mocks.notificationUpdateMany,
      delete: mocks.notificationDelete,
      deleteMany: mocks.notificationDeleteMany,
    },
    auditLog: {
      findFirst: mocks.auditLogFindFirst,
      create: mocks.auditLogCreate,
    },
    user: {
      findUnique: mocks.userFindUnique,
    },
  },
}));

import { DELETE as clearNotificationsDelete, GET as notificationsGet } from '@/app/api/notifications/route';
import { DELETE as notificationDeleteById } from '@/app/api/notifications/[id]/route';
import { POST as readAllPost } from '@/app/api/notifications/read-all/route';
import { PATCH as profilePatch } from '@/app/api/auth/profile/route';
import { createNotification } from '@/features/notifications/services/notification.service';

describe('Notifications pagination, dismissal, read-all & student preferences', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT', email: 's@campus.edu', name: 'Sam' });
    mocks.auditLogFindFirst.mockResolvedValue(null);
    mocks.auditLogCreate.mockResolvedValue({});
  });

  it('supports legacy array mode and paginated filtered mode on GET /api/notifications', async () => {
    mocks.notificationFindMany.mockResolvedValueOnce([{ id: 'n1', read: false }]);
    const legacyRes = await notificationsGet(new NextRequest('http://localhost/api/notifications'));
    expect(legacyRes.status).toBe(200);
    expect(await legacyRes.json()).toEqual([{ id: 'n1', read: false }]);

    mocks.notificationCount.mockResolvedValueOnce(15).mockResolvedValueOnce(15);
    mocks.notificationFindMany.mockResolvedValueOnce([{ id: 'n11', read: false }]);

    const pageRes = await notificationsGet(
      new NextRequest('http://localhost/api/notifications?paginated=true&page=2&limit=10&filter=unread')
    );
    expect(pageRes.status).toBe(200);
    const body = await pageRes.json();
    expect(body).toEqual({
      data: [{ id: 'n11', read: false }],
      meta: { total: 15, unreadCount: 15, page: 2, limit: 10, totalPages: 2 },
    });
    expect(mocks.notificationFindMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { userId: 'stu-1', read: false },
        take: 10,
        skip: 10,
      })
    );
  });

  it('deletes single owned notification and clears read notifications safely', async () => {
    mocks.notificationFindUnique.mockResolvedValueOnce({ id: 'n1', userId: 'other-user' });
    const forbidden = await notificationDeleteById(
      new NextRequest('http://localhost/api/notifications/n1', { method: 'DELETE' }),
      { params: Promise.resolve({ id: 'n1' }) }
    );
    expect(forbidden.status).toBe(403);

    mocks.notificationFindUnique.mockResolvedValueOnce({ id: 'n1', userId: 'stu-1' });
    mocks.notificationDelete.mockResolvedValueOnce({ id: 'n1' });
    const ok = await notificationDeleteById(
      new NextRequest('http://localhost/api/notifications/n1', { method: 'DELETE' }),
      { params: Promise.resolve({ id: 'n1' }) }
    );
    expect(ok.status).toBe(200);
    expect(mocks.notificationDelete).toHaveBeenCalledWith({ where: { id: 'n1' } });

    mocks.notificationDeleteMany.mockResolvedValueOnce({ count: 4 });
    const cleared = await clearNotificationsDelete(
      new NextRequest('http://localhost/api/notifications?readOnly=true', { method: 'DELETE' })
    );
    expect(cleared.status).toBe(200);
    expect(await cleared.json()).toEqual({ success: true, deletedCount: 4 });
  });

  it('marks all unread notifications as read in one query on POST /api/notifications/read-all', async () => {
    mocks.notificationUpdateMany.mockResolvedValueOnce({ count: 7 });
    const res = await readAllPost(
      new NextRequest('http://localhost/api/notifications/read-all', { method: 'POST' })
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, count: 7 });
    expect(mocks.notificationUpdateMany).toHaveBeenCalledWith({
      where: { userId: 'stu-1', read: false },
      data: { read: true },
    });
  });

  it('persists student notificationPreferences via PATCH /api/auth/profile and enforces opt-outs', async () => {
    mocks.userFindUnique.mockResolvedValueOnce({
      id: 'stu-1',
      email: 's@campus.edu',
      name: 'Sam',
      role: 'STUDENT',
    });

    const patchRes = await profilePatch(
      new Request('http://localhost/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notificationPreferences: { verificationReminders: false },
        }),
      })
    );
    expect(patchRes.status).toBe(200);
    const patchJson = await patchRes.json();
    expect(patchJson.notificationPreferences.verificationReminders).toBe(false);
    expect(mocks.auditLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'student.preferences.notifications',
          targetId: 'stu-1',
        }),
      })
    );

    // Enforcement: verification reminder skipped when opted out
    mocks.auditLogFindFirst.mockResolvedValueOnce({
      metadata: { verificationReminders: false },
    });
    const skipped = await createNotification(
      'stu-1',
      'Your issue was marked as fixed. Please verify.',
      'iss-1'
    );
    expect(skipped).toBeNull();
    expect(mocks.notificationCreate).not.toHaveBeenCalled();
  });
});
