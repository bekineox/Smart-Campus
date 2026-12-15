import { ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { AuthenticatedUser } from '@smart-campus/shared';
import { JwtAuthGuard } from '../src/common/guards/jwt-auth.guard';
import { AuditService } from '../src/common/services/audit.service';
import { AdvisoriesController } from '../src/modules/advisories/advisories.controller';
import { AdvisoriesService } from '../src/modules/advisories/advisories.service';
import { AssetsService } from '../src/modules/assets/assets.service';
import { AuditLogsService } from '../src/modules/audit/audit-logs.service';
import { PrismaService } from '../src/prisma/prisma.service';

const studentUser: AuthenticatedUser = {
  id: 'student-1',
  email: 'student@amu.edu.et',
  name: 'Student',
  role: 'STUDENT',
  departmentId: null,
  isManager: false,
};

describe('Operations Modules (Advisories, Assets, AuditLogs)', () => {
  it('blocks non-admin scope=all advisory queries and allows active public listing', async () => {
    const listActiveVisible = jest.fn().mockResolvedValue({ advisories: [] });
    const moduleRef = await Test.createTestingModule({
      controllers: [AdvisoriesController],
      providers: [
        {
          provide: AdvisoriesService,
          useValue: {
            listAll: jest.fn(),
            listActiveVisible,
          },
        },
        {
          provide: JwtAuthGuard,
          useValue: {
            resolveUserFromRequest: jest.fn().mockResolvedValue(studentUser),
          },
        },
      ],
    }).compile();

    const controller = moduleRef.get(AdvisoriesController);
    await expect(controller.findAll({} as never, 'all')).rejects.toThrow(
      ForbiddenException,
    );

    const active = await controller.findAll({} as never, 'active');
    expect(listActiveVisible).toHaveBeenCalledWith(studentUser);
    expect(active).toEqual({ advisories: [] });
  });

  it('rejects asset mutations from students and falls back to default presets on DB error', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        AssetsService,
        {
          provide: PrismaService,
          useValue: {
            campusAsset: {
              findMany: jest.fn().mockRejectedValue(new Error('DB down')),
            },
            issue: {
              findMany: jest.fn().mockResolvedValue([]),
            },
          },
        },
        { provide: AuditService, useValue: { createAuditLog: jest.fn() } },
      ],
    }).compile();

    const service = moduleRef.get(AssetsService);

    await expect(
      service.upsertAsset(
        studentUser,
        { building: 'Main Library', room: '101', category: 'ELECTRICITY' },
        {} as never,
      ),
    ).rejects.toThrow(ForbiddenException);

    const fallback = await service.listAssets();
    expect(fallback.assets.length).toBeGreaterThan(0);
    expect(fallback.buildings.length).toBeGreaterThan(0);
  });

  it('supports both legacy and paged audit log queries', async () => {
    const findMany = jest.fn().mockResolvedValue([{ id: 'log-1', action: 'auth.login' }]);
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuditLogsService,
        {
          provide: PrismaService,
          useValue: {
            auditLog: {
              findMany,
              count: jest.fn().mockResolvedValue(1),
            },
            user: {
              findMany: jest.fn().mockResolvedValue([]),
            },
          },
        },
      ],
    }).compile();

    const service = moduleRef.get(AuditLogsService);
    const legacy = await service.queryLogs({ take: '10' });
    expect(Array.isArray(legacy)).toBe(true);

    const paged = await service.queryLogs({ format: 'paged', page: '1', limit: '20' });
    expect(paged).toMatchObject({
      totalCount: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    });
  });
});
