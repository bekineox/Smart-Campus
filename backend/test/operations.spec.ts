import { ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { AuthenticatedUser } from '@smart-campus/shared';
import { JwtAuthGuard } from '../src/common/guards/jwt-auth.guard';
import { AuditService } from '../src/common/services/audit.service';
import { AdvisoriesController } from '../src/modules/advisories/advisories.controller';
import { AdvisoriesService } from '../src/modules/advisories/advisories.service';
import { AssetsService } from '../src/modules/assets/assets.service';
import { AuditLogsService } from '../src/modules/audit/audit-logs.service';
import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { PrismaService } from '../src/prisma/prisma.service';

const studentUser: AuthenticatedUser = {
  id: 'student-1',
  email: 'student@amu.edu.et',
  name: 'Student',
  role: 'STUDENT',
  departmentId: null,
  isManager: false,
};

const unionPresidentUser: AuthenticatedUser = {
  id: 'union-1',
  email: 'union@amu.edu.et',
  name: 'Union President',
  role: 'UNION_PRESIDENT',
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

  it('blocks UNION_PRESIDENT from scope=all and mutating campus advisories', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AdvisoriesController],
      providers: [
        AdvisoriesService,
        {
          provide: PrismaService,
          useValue: {
            campusAdvisory: {
              findUnique: jest.fn(),
              create: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
            },
            user: { findMany: jest.fn() },
            department: { findUnique: jest.fn() },
          },
        },
        { provide: NotificationsService, useValue: { emitCreated: jest.fn() } },
        { provide: AuditService, useValue: { createAuditLog: jest.fn() } },
        {
          provide: JwtAuthGuard,
          useValue: {
            resolveUserFromRequest: jest.fn().mockResolvedValue(unionPresidentUser),
          },
        },
      ],
    }).compile();

    const controller = moduleRef.get(AdvisoriesController);
    const service = moduleRef.get(AdvisoriesService);

    await expect(controller.findAll({} as never, 'all')).rejects.toThrow(
      ForbiddenException,
    );
    await expect(
      service.create(
        unionPresidentUser,
        {
          message: 'Unauthorized campus alert',
          audience: 'ALL',
          severity: 'EMERGENCY',
          pinBanner: true,
        },
        {} as never,
      ),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.update(unionPresidentUser, 'adv-1', { isActive: false }, {} as never),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.remove(unionPresidentUser, 'adv-1', {} as never),
    ).rejects.toThrow(ForbiddenException);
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

  it('tags created campus advisory notifications as ANNOUNCEMENT instead of BUILDING_WATCH', async () => {
    const createManyAndReturn = jest.fn().mockImplementation(async (args: { data: Array<{ userId: string; message: string; category: string }> }) =>
      args.data.map((row, idx) => ({
        id: `adv-n-${idx}`,
        ...row,
        read: false,
        issueId: null,
        createdAt: new Date(),
      })),
    );
    const emitCreated = jest.fn();

    const txMock = {
      campusAdvisory: {
        create: jest.fn().mockResolvedValue({
          id: 'adv-1',
          title: 'Water Shutoff',
          message: 'Scheduled tank cleaning',
          audience: 'ALL',
          severity: 'MAINTENANCE',
          departmentId: null,
          pinBanner: true,
          expiresAt: null,
          isActive: true,
          recipientCount: 1,
          createdAt: new Date(),
          department: null,
          createdBy: { id: 'admin-1', name: 'Admin', email: 'admin@amu.edu.et' },
        }),
      },
      notification: { createManyAndReturn },
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AdvisoriesService,
        {
          provide: PrismaService,
          useValue: {
            user: { findMany: jest.fn().mockResolvedValue([{ id: 'stu-1' }]) },
            department: { findUnique: jest.fn() },
            $transaction: jest.fn(async (cb: (tx: typeof txMock) => Promise<unknown>) => cb(txMock)),
          },
        },
        { provide: NotificationsService, useValue: { emitCreated } },
        { provide: AuditService, useValue: { createAuditLog: jest.fn() } },
      ],
    }).compile();

    const service = moduleRef.get(AdvisoriesService);
    const result = await service.create(
      {
        id: 'admin-1',
        email: 'admin@amu.edu.et',
        name: 'Admin',
        role: 'ADMIN',
      },
      {
        title: 'Water Shutoff',
        message: 'Scheduled tank cleaning',
        audience: 'ALL',
        severity: 'MAINTENANCE',
        pinBanner: true,
      },
      {} as never,
    );

    expect(result.count).toBe(1);
    expect(createManyAndReturn).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          userId: 'stu-1',
          category: 'ANNOUNCEMENT',
        }),
      ],
    });
    expect(emitCreated).toHaveBeenCalledTimes(1);
  });

  it('emits a single broadcast event for large campus advisories instead of per-user NOTIFY calls', async () => {
    const recipients = Array.from({ length: 12 }, (_, idx) => ({
      id: `stu-${idx}`,
      notificationPreferences: null,
    }));
    const createManyAndReturn = jest.fn().mockImplementation(async (args: { data: Array<{ userId: string; message: string; category: string }> }) =>
      args.data.map((row, idx) => ({
        id: `adv-n-${idx}`,
        ...row,
        read: false,
        issueId: null,
        createdAt: new Date(),
      })),
    );
    const emitCreated = jest.fn();
    const emitBroadcastCreated = jest.fn();

    const txMock = {
      campusAdvisory: {
        create: jest.fn().mockResolvedValue({
          id: 'adv-big',
          title: 'Campus Maintenance',
          message: 'Planned outage tonight',
          audience: 'ALL',
          severity: 'MAINTENANCE',
          departmentId: null,
          pinBanner: true,
          expiresAt: null,
          isActive: true,
          recipientCount: recipients.length,
          createdAt: new Date(),
          department: null,
          createdBy: { id: 'admin-1', name: 'Admin', email: 'admin@amu.edu.et' },
        }),
      },
      notification: { createManyAndReturn },
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AdvisoriesService,
        {
          provide: PrismaService,
          useValue: {
            user: { findMany: jest.fn().mockResolvedValue(recipients) },
            department: { findUnique: jest.fn() },
            $transaction: jest.fn(async (cb: (tx: typeof txMock) => Promise<unknown>) => cb(txMock)),
          },
        },
        {
          provide: NotificationsService,
          useValue: { emitCreated, emitBroadcastCreated },
        },
        { provide: AuditService, useValue: { createAuditLog: jest.fn() } },
      ],
    }).compile();

    const service = moduleRef.get(AdvisoriesService);
    const result = await service.create(
      { id: 'admin-1', email: 'admin@amu.edu.et', name: 'Admin', role: 'ADMIN' },
      {
        title: 'Campus Maintenance',
        message: 'Planned outage tonight',
        audience: 'ALL',
        severity: 'MAINTENANCE',
        pinBanner: true,
      },
      {} as never,
    );

    expect(result.count).toBe(12);
    expect(emitCreated).not.toHaveBeenCalled();
    expect(emitBroadcastCreated).toHaveBeenCalledTimes(1);
    expect(emitBroadcastCreated).toHaveBeenCalledWith(
      expect.objectContaining({
        category: 'ANNOUNCEMENT',
        recipientCount: 12,
        advisoryId: 'adv-big',
      }),
    );
  });
});
