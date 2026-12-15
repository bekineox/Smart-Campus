import { beforeEach, describe, expect, it, vi } from 'vitest';
import { hasPermission } from '@/lib/permissions';
import {
  getRequiredPermissionForRoute,
  getRequiredRoleForPortalPath,
  PORTAL_HOME_BY_ROLE,
} from '@/lib/navigation.config';
import { resolvePostAuthDestination } from '@/lib/auth-redirect';

const {
  mockGetAuthUser,
  mockCreateAuditLog,
  mockDeleteImage,
  mockRevalidatePath,
  mockPrisma,
} = vi.hoisted(() => ({
  mockGetAuthUser: vi.fn(),
  mockCreateAuditLog: vi.fn(),
  mockDeleteImage: vi.fn(),
  mockRevalidatePath: vi.fn(),
  mockPrisma: {
    unionPageBlock: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      upsert: vi.fn(),
      delete: vi.fn(),
    },
    unionNewsPost: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    unionLeader: { findMany: vi.fn() },
    unionActivity: { findMany: vi.fn(), findFirst: vi.fn() },
    unionClub: { findMany: vi.fn() },
    unionOpportunity: { findMany: vi.fn(), findFirst: vi.fn() },
    unionClubProposal: { create: vi.fn() },
    unionActivityRegistration: { create: vi.fn() },
    unionEndorsementRequest: { create: vi.fn() },
  },
}));

vi.mock('@/lib/auth', () => ({ getAuthUser: mockGetAuthUser }));
vi.mock('@/lib/audit', () => ({ createAuditLog: mockCreateAuditLog }));
vi.mock('@/lib/cloudinary', () => ({
  deleteImage: mockDeleteImage,
  extractUnionMediaPublicId: vi.fn(() => null),
  resolveImageUploadError: vi.fn(() => ({ status: 500, message: 'err' })),
  uploadImageBuffer: vi.fn(),
}));
vi.mock('next/cache', () => ({ revalidatePath: mockRevalidatePath }));
vi.mock('@/lib/prisma', () => ({ prisma: mockPrisma }));

import { PUT as putBlock } from '@/app/api/union-cms/blocks/route';
import { POST as postResource } from '@/app/api/union-cms/[resource]/route';
import { POST as postPublicIntake } from '@/app/api/public/union-intake/route';
import { GET as getPublicContent } from '@/app/api/public/union-content/route';

describe('UNION_PRESIDENT RBAC & /union-studio guards', () => {
  it('isolates UNION_PRESIDENT capability to union:cms and announcements:manage', () => {
    expect(hasPermission('UNION_PRESIDENT', 'union:cms')).toBe(true);
    expect(hasPermission('UNION_PRESIDENT', 'announcements:manage')).toBe(true);
    expect(hasPermission('UNION_PRESIDENT', 'users:manage')).toBe(false);
    expect(hasPermission('UNION_PRESIDENT', 'sla:manage')).toBe(false);
    expect(hasPermission('ADMIN', 'union:cms')).toBe(true);
    expect(hasPermission('STUDENT', 'union:cms')).toBe(false);

    expect(PORTAL_HOME_BY_ROLE.UNION_PRESIDENT).toBe('/union-studio');
    expect(getRequiredRoleForPortalPath('/union-studio/pages')).toBe('UNION_PRESIDENT');
    expect(getRequiredPermissionForRoute('/union-studio/news')).toBe('union:cms');
    expect(resolvePostAuthDestination('UNION_PRESIDENT', null)).toBe('/union-studio');
    expect(resolvePostAuthDestination('UNION_PRESIDENT', '/admin/users')).toBe('/union-studio');
    expect(resolvePostAuthDestination('STUDENT', '/union-studio/pages')).toBe('/student/dashboard');
  });
});

describe('Union CMS API routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects unauthenticated and non-president block updates, and allows UNION_PRESIDENT upsert with Cloudinary cleanup', async () => {
    mockGetAuthUser.mockResolvedValueOnce(null);
    const unauthRes = await putBlock(
      new Request('http://localhost/api/union-cms/blocks', {
        method: 'PUT',
        body: JSON.stringify({}),
      })
    );
    expect(unauthRes.status).toBe(401);

    mockGetAuthUser.mockResolvedValueOnce({
      id: 'stu-1',
      email: 'alice@amu.edu.et',
      name: 'Alice',
      role: 'STUDENT',
    });
    const forbiddenRes = await putBlock(
      new Request('http://localhost/api/union-cms/blocks', {
        method: 'PUT',
        body: JSON.stringify({}),
      })
    );
    expect(forbiddenRes.status).toBe(403);

    mockGetAuthUser.mockResolvedValueOnce({
      id: 'pres-1',
      email: 'president@amu.edu.et',
      name: 'Union President',
      role: 'UNION_PRESIDENT',
    });
    mockPrisma.unionPageBlock.findUnique.mockResolvedValueOnce({
      id: 'blk-1',
      imagePublicId: 'smart-campus/union/old-hero',
    });
    mockPrisma.unionPageBlock.upsert.mockResolvedValueOnce({
      id: 'blk-1',
      pageKey: 'home',
      sectionKey: 'hero',
      headline: 'Updated Hero Headline',
    });

    const okRes = await putBlock(
      new Request('http://localhost/api/union-cms/blocks', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageKey: 'home',
          sectionKey: 'hero',
          headline: 'Updated Hero Headline',
          imageUrl: 'https://res.cloudinary.com/demo/image/upload/smart-campus/union/new-hero.jpg',
          imagePublicId: 'smart-campus/union/new-hero',
        }),
      })
    );

    expect(okRes.status).toBe(200);
    expect(mockDeleteImage).toHaveBeenCalledWith('smart-campus/union/old-hero');
    expect(mockCreateAuditLog).toHaveBeenCalledOnce();
    expect(mockRevalidatePath).toHaveBeenCalledWith('/');
  });

  it('creates news dispatch items via /api/union-cms/news and rejects unknown resource', async () => {
    mockGetAuthUser.mockResolvedValue({
      id: 'pres-1',
      email: 'president@amu.edu.et',
      name: 'Union President',
      role: 'UNION_PRESIDENT',
    });

    const badResource = await postResource(
      new Request('http://localhost/api/union-cms/unknown', { method: 'POST', body: '{}' }),
      { params: Promise.resolve({ resource: 'unknown' }) }
    );
    expect(badResource.status).toBe(404);

    mockPrisma.unionNewsPost.create.mockResolvedValueOnce({
      id: 'news-1',
      slug: 'semester-update',
      title: 'Semester Opening Address',
    });

    const createdRes = await postResource(
      new Request('http://localhost/api/union-cms/news', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Semester Opening Address',
          summary: 'Summary of student assembly resolutions for the spring term.',
          category: 'Union Update',
          dateLabel: 'Dec 15, 2026',
          imageUrl: '/images/union/news-library.jpg',
          imageAlt: 'Library reading hall',
        }),
      }),
      { params: Promise.resolve({ resource: 'news' }) }
    );

    expect(createdRes.status).toBe(201);
    expect(mockCreateAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'union.cms.news.create' })
    );
  });

  it('records public club proposal intake and serves public union-content gracefully on DB fallback', async () => {
    mockPrisma.unionClubProposal.create.mockResolvedValueOnce({ id: 'prop-1' });

    const intakeRes = await postPublicIntake(
      new Request('http://localhost/api/public/union-intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'club-proposal',
          clubName: 'AMU Solar Builders Guild',
          category: 'Technology',
          proposerName: 'Abel Tesfaye',
          proposerEmail: 'abel@amu.edu.et',
          studentIdCode: 'AMU/1022/16',
          missionSummary: 'Design clean solar microgrids across student labs.',
        }),
      })
    );
    expect(intakeRes.status).toBe(201);

    mockPrisma.unionPageBlock.findMany.mockRejectedValueOnce(new Error('DB offline'));
    const fallbackRes = await getPublicContent(
      new Request('http://localhost/api/public/union-content')
    );
    expect(fallbackRes.status).toBe(200);
    const json = (await fallbackRes.json()) as { hasLiveData: boolean };
    expect(json.hasLiveData).toBe(false);
  });
});
