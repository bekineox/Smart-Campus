import { BadRequestException, HttpException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { AuthenticatedUser } from '@smart-campus/shared';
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
});
