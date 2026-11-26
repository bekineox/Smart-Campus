import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '@/app/api/issues/[id]/verify/route';
import { NextRequest } from 'next/server';

const { getAuthUser, prismaFindUnique, prismaUpdate, createNotification } = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  prismaFindUnique: vi.fn(),
  prismaUpdate: vi.fn(),
  createNotification: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      findUnique: prismaFindUnique,
      update: prismaUpdate,
    },
  },
}));

vi.mock('@/features/notifications/services/notification.service', () => ({
  createNotification,
}));

describe('POST /api/issues/:id/verify', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 500 if an error is thrown in the try block', async () => {
    getAuthUser.mockResolvedValue({
      id: 'user-1',
      role: 'STUDENT',
    });

    prismaFindUnique.mockResolvedValue({
      id: 'issue-1',
      authorId: 'user-1',
      status: 'VERIFICATION',
      description: 'Test description',
    });

    // Mock an error to be thrown inside the try block
    prismaUpdate.mockRejectedValue(new Error('Database error'));

    const req = new NextRequest('http://localhost/api/issues/issue-1/verify', {
      method: 'POST',
      body: JSON.stringify({ resolved: true }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: 'issue-1' }) });

    expect(res.status).toBe(500);
    const data = await res.json();
    expect(data).toEqual({ message: 'Failed to verify issue' });
  });

  it('returns 500 if a non-Error is thrown in the try block', async () => {
    getAuthUser.mockResolvedValue({
      id: 'user-1',
      role: 'STUDENT',
    });

    prismaFindUnique.mockResolvedValue({
      id: 'issue-1',
      authorId: 'user-1',
      status: 'VERIFICATION',
      description: 'Test description',
    });

    // Mock a string to be thrown inside the try block
    prismaUpdate.mockRejectedValue('String error');

    const req = new NextRequest('http://localhost/api/issues/issue-1/verify', {
      method: 'POST',
      body: JSON.stringify({ resolved: true }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: 'issue-1' }) });

    expect(res.status).toBe(500);
    const data = await res.json();
    expect(data).toEqual({ message: 'Failed to verify issue' });
  });
});
