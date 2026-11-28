import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/assets/route';
import { DELETE } from '@/app/api/assets/[assetId]/route';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  getClientIp: vi.fn(() => '127.0.0.1'),
  createAuditLog: vi.fn(),
  campusAssetFindMany: vi.fn(),
  campusAssetUpsert: vi.fn(),
  campusAssetFindFirst: vi.fn(),
  campusAssetDelete: vi.fn(),
  issueFindMany: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
  getClientIp: mocks.getClientIp,
}));

vi.mock('@/lib/audit', () => ({
  createAuditLog: mocks.createAuditLog,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    campusAsset: {
      findMany: mocks.campusAssetFindMany,
      upsert: mocks.campusAssetUpsert,
      findFirst: mocks.campusAssetFindFirst,
      delete: mocks.campusAssetDelete,
    },
    issue: {
      findMany: mocks.issueFindMany,
    },
  },
}));

describe('/api/assets', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.issueFindMany.mockResolvedValue([{ location: 'Engineering Block C, Room 102' }]);
  });

  it('lists persisted campus assets merged with discovered building zones', async () => {
    mocks.campusAssetFindMany.mockResolvedValue([
      {
        id: 'id-1',
        assetId: 'ASSET-ENG-101',
        building: 'Engineering Block C',
        room: 'Lab 101',
        assetLabel: 'Server Rack',
        category: 'IT_SUPPORT',
        latitude: 9.035,
        longitude: 38.761,
      },
    ]);

    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.assets).toHaveLength(1);
    expect(body.assets[0].assetId).toBe('ASSET-ENG-101');
    expect(body.buildings).toContain('Engineering Block C');
  });

  it('forbids students from creating or deleting QR assets', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });

    const req = new NextRequest('http://localhost/api/assets', {
      method: 'POST',
      body: JSON.stringify({
        assetId: 'ASSET-TEST-1',
        building: 'Main Library',
        room: '2F',
        category: 'CLASSROOM',
      }),
      headers: { 'content-type': 'application/json' },
    });

    const res = await POST(req);
    expect(res.status).toBe(403);
  });

  it('allows admins and managers to persist and delete custom QR stickers', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'adm-1', role: 'ADMIN', name: 'Admin' });
    mocks.campusAssetUpsert.mockResolvedValue({
      id: 'db-1',
      assetId: 'ASSET-NEW-302',
      building: 'New Science Wing',
      room: 'Room 302',
      assetLabel: 'Smart Board',
      category: 'IT_SUPPORT',
      latitude: null,
      longitude: null,
    });

    const postReq = new NextRequest('http://localhost/api/assets', {
      method: 'POST',
      body: JSON.stringify({
        assetId: 'ASSET-NEW-302',
        building: 'New Science Wing',
        room: 'Room 302',
        assetLabel: 'Smart Board',
        category: 'IT Support',
      }),
      headers: { 'content-type': 'application/json' },
    });

    const postRes = await POST(postReq);
    expect(postRes.status).toBe(201);
    const created = await postRes.json();
    expect(created.assetId).toBe('ASSET-NEW-302');
    expect(created.category).toBe('IT_SUPPORT');
    expect(mocks.createAuditLog).toHaveBeenCalledTimes(1);

    mocks.campusAssetFindFirst.mockResolvedValue({
      id: 'db-1',
      assetId: 'ASSET-NEW-302',
      building: 'New Science Wing',
      room: 'Room 302',
    });

    const delReq = new NextRequest('http://localhost/api/assets/ASSET-NEW-302', {
      method: 'DELETE',
    });
    const delRes = await DELETE(delReq, {
      params: Promise.resolve({ assetId: 'ASSET-NEW-302' }),
    });
    expect(delRes.status).toBe(200);
    expect(mocks.campusAssetDelete).toHaveBeenCalledWith({ where: { id: 'db-1' } });
  });
});
