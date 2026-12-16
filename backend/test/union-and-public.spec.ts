import { BadRequestException, HttpException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  NewsPostUpsertSchema,
  PageBlockUpsertSchema,
  type AuthenticatedUser,
} from '@smart-campus/shared';
import { AuditService } from '../src/common/services/audit.service';
import { CloudinaryService } from '../src/common/services/cloudinary.service';
import { IssueDiscoveryService } from '../src/modules/issues/issue-discovery.service';
import { PublicService } from '../src/modules/public/public.service';
import { UnionCmsController } from '../src/modules/union-cms/union-cms.controller';
import { UnionCmsService } from '../src/modules/union-cms/union-cms.service';
import { PrismaService } from '../src/prisma/prisma.service';

const adminUser: AuthenticatedUser = {
  id: 'admin-1',
  email: 'admin@amu.edu.et',
  name: 'Admin',
  role: 'ADMIN',
  departmentId: null,
  isManager: false,
};

describe('UnionCms & Public Modules', () => {
  it('validates CMS resource names and required query parameters', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [UnionCmsController],
      providers: [
        UnionCmsService,
        {
          provide: PrismaService,
          useValue: {
            unionNewsPost: {
              create: jest.fn().mockResolvedValue({ id: 'news-1', slug: 'campus-update' }),
            },
          },
        },
        { provide: CloudinaryService, useValue: { deleteImage: jest.fn() } },
        { provide: AuditService, useValue: { createAuditLog: jest.fn() } },
      ],
    }).compile();

    const controller = moduleRef.get(UnionCmsController);

    await expect(controller.listResource('unknown-table')).rejects.toThrow(
      NotFoundException,
    );

    expect(() => controller.deleteResource(adminUser, 'news', undefined, {} as never)).toThrow(
      BadRequestException,
    );

    const resStatus = jest.fn();
    const created = await controller.createResource(
      adminUser,
      'news',
      {
        title: 'Campus Solar Upgrade Complete',
        summary: 'Solar battery backups are online across Main Library.',
        category: 'Infrastructure',
        dateLabel: 'Dec 15, 2026',
        imageUrl: '/images/hero.jpg',
        imageAlt: 'Campus solar panels',
      },
      {} as never,
      { status: resStatus } as never,
    );

    expect(resStatus).toHaveBeenCalledWith(201);
    expect(created).toEqual({ item: { id: 'news-1', slug: 'campus-update' } });
  });

  it('handles public union intake submissions and returns fallback overview on DB failure', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        PublicService,
        {
          provide: PrismaService,
          useValue: {
            issue: {
              count: jest.fn().mockRejectedValue(new Error('DB connection error')),
            },
            unionClubProposal: {
              create: jest.fn().mockResolvedValue({ id: 'prop-1' }),
            },
            unionClub: {
              findFirst: jest
                .fn()
                .mockResolvedValueOnce({
                  id: 'club-1',
                  slug: 'eng-innovation',
                  name: 'AMU Engineering & Innovation Society',
                  registrationOpen: true,
                })
                .mockResolvedValueOnce({
                  id: 'club-2',
                  slug: 'closed-club',
                  name: 'Closed Club',
                  registrationOpen: false,
                }),
            },
            unionClubRegistration: {
              create: jest.fn().mockResolvedValue({
                id: 'creg-1',
                clubName: 'AMU Engineering & Innovation Society',
              }),
            },
            unionActivity: {
              findFirst: jest.fn().mockResolvedValue(null),
            },
          },
        },
        {
          provide: IssueDiscoveryService,
          useValue: { listDynamicCategories: jest.fn() },
        },
      ],
    }).compile();

    const service = moduleRef.get(PublicService);

    const overview = await service.getOverview();
    expect(overview.payload.hasLiveData).toBe(false);
    expect(overview.cacheControl).toBe('no-store');

    const proposal = await service.submitUnionIntake({
      kind: 'club-proposal',
      clubName: 'Robotics Guild',
      category: 'Technology',
      proposerName: 'Abebe Kebede',
      proposerEmail: 'AB@AMU.EDU.ET',
      studentIdCode: 'nsr/001/15',
      missionSummary: 'Autonomous robotics workshops and competitions.',
    });
    expect(proposal).toEqual({ id: 'prop-1', status: 'PENDING' });

    await expect(
      service.submitUnionIntake({
        kind: 'activity-registration',
        activitySlugOrId: 'missing-event',
        studentName: 'Abebe',
        studentIdCode: 'NSR/001/15',
        campus: 'Main',
      }),
    ).rejects.toThrow(NotFoundException);

    const clubReg = await service.submitUnionIntake({
      kind: 'club-registration',
      clubIdOrSlug: 'eng-innovation',
      clubName: 'AMU Engineering & Innovation Society',
      studentName: 'Hanna Tesfaye',
      studentIdCode: 'nsr/2045/16',
      department: 'Software Engineering',
      yearLevel: '3rd Year',
    });
    expect(clubReg).toEqual({
      id: 'creg-1',
      clubName: 'AMU Engineering & Innovation Society',
      status: 'PENDING',
    });

    await expect(
      service.submitUnionIntake({
        kind: 'club-registration',
        clubIdOrSlug: 'closed-club',
        clubName: 'Closed Club',
        studentName: 'Hanna Tesfaye',
        studentIdCode: 'nsr/2045/16',
        department: 'Software Engineering',
        yearLevel: '3rd Year',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('validates and uploads Union Studio hero videos via Cloudinary', async () => {
    const uploadVideoBuffer = jest.fn().mockResolvedValue({
      url: 'https://res.cloudinary.com/demo/video/upload/smart-campus/union/hero.mp4',
      publicId: 'smart-campus/union/hero',
    });

    const moduleRef = await Test.createTestingModule({
      controllers: [UnionCmsController],
      providers: [
        UnionCmsService,
        { provide: PrismaService, useValue: {} },
        {
          provide: CloudinaryService,
          useValue: {
            uploadVideoBuffer,
            createSignedVideoUploadParams: jest.fn().mockReturnValue({
              cloudName: 'demo',
              apiKey: 'key-1',
              timestamp: 1734360000,
              folder: 'smart-campus/union',
              signature: 'sig-abc123',
              resourceType: 'video',
            }),
            resolveImageUploadError: (err: unknown, fallback: string) => {
              const status = (err as { status?: number })?.status ?? 500;
              const message = err instanceof Error ? err.message : fallback;
              return { status, message };
            },
          },
        },
        { provide: AuditService, useValue: { createAuditLog: jest.fn() } },
      ],
    }).compile();

    const controller = moduleRef.get(UnionCmsController);

    // Invalid signature rejected
    await expect(
      controller.uploadVideo(
        adminUser,
        {
          size: 16,
          mimetype: 'video/mp4',
          buffer: Buffer.from('not-an-mp4-buffer'),
        },
        {} as never,
      ),
    ).rejects.toThrow(HttpException);

    // Valid MP4 ftyp header succeeds
    const mp4Buffer = Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]);
    const res = await controller.uploadVideo(
      adminUser,
      {
        size: mp4Buffer.length,
        mimetype: 'video/mp4',
        buffer: mp4Buffer,
      },
      {} as never,
    );

    expect(uploadVideoBuffer).toHaveBeenCalledWith(mp4Buffer, 'smart-campus/union');
    expect(res).toEqual({
      url: 'https://res.cloudinary.com/demo/video/upload/smart-campus/union/hero.mp4',
      publicId: 'smart-campus/union/hero',
    });

    const sig = await controller.createVideoUploadSignature(adminUser, {} as never);
    expect(sig).toMatchObject({
      cloudName: 'demo',
      folder: 'smart-campus/union',
      signature: 'sig-abc123',
      resourceType: 'video',
    });
  });

  it('rejects traversal publicIds in deleteMedia, cleanupReplacedMedia, and Union CMS schemas', async () => {
    const cloudinary = new CloudinaryService();
    const deleteImageSpy = jest.spyOn(cloudinary, 'deleteImage').mockResolvedValue(undefined);
    const deleteAssetSpy = jest.spyOn(cloudinary, 'deleteAsset').mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        UnionCmsService,
        {
          provide: PrismaService,
          useValue: {
            unionNewsPost: {
              findUnique: jest.fn().mockResolvedValue({
                id: 'news-legacy-1',
                imagePublicId: 'smart-campus/union/../issues/legacy-secret',
              }),
              delete: jest.fn().mockResolvedValue({ id: 'news-legacy-1' }),
            },
          },
        },
        { provide: CloudinaryService, useValue: cloudinary },
        { provide: AuditService, useValue: { createAuditLog: jest.fn() } },
      ],
    }).compile();

    const service = moduleRef.get(UnionCmsService);
    const req = { headers: {}, ip: '127.0.0.1' } as never;

    for (const badId of [
      'smart-campus/union/../issues/secret',
      'smart-campus/union/../comments/user-1/pic',
      'smart-campus/union/./hero',
      'smart-campus/union//hero',
      'smart-campus/issues/secret',
    ]) {
      await expect(service.deleteMedia(adminUser, { publicId: badId }, req)).rejects.toThrow(
        BadRequestException,
      );
    }

    // Even if paired with a valid imageUrl, an invalid publicId must be rejected
    await expect(
      service.deleteMedia(
        adminUser,
        {
          publicId: 'smart-campus/union/../issues/secret',
          imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/smart-campus/union/hero.jpg',
        },
        req,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(deleteImageSpy).not.toHaveBeenCalled();

    // Valid Union Studio publicId succeeds
    const ok = await service.deleteMedia(
      adminUser,
      { publicId: 'smart-campus/union/hero-banner' },
      req,
    );
    expect(ok).toEqual({ deleted: true, publicId: 'smart-campus/union/hero-banner' });
    expect(deleteImageSpy).toHaveBeenCalledWith('smart-campus/union/hero-banner');

    // Legacy/tampered DB imagePublicId outside strict smart-campus/union/ is skipped during cleanup
    await service.deleteResource(adminUser, 'news', 'news-legacy-1', req);
    expect(deleteAssetSpy).not.toHaveBeenCalled();

    // Schemas reject traversal publicIds on upsert payloads
    expect(
      NewsPostUpsertSchema.safeParse({
        title: 'Valid Headline',
        summary: 'Valid summary paragraph here.',
        category: 'News',
        dateLabel: 'Dec 16, 2026',
        imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/smart-campus/union/hero.jpg',
        imagePublicId: 'smart-campus/union/../issues/secret',
        imageAlt: 'Hero alt',
      }).success,
    ).toBe(false);

    expect(
      PageBlockUpsertSchema.safeParse({
        pageKey: 'home',
        sectionKey: 'hero',
        metaJson: { videoPublicId: 'smart-campus/union/../issues/video' },
      }).success,
    ).toBe(false);
  });
});
