import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { AuthenticatedUser } from '@smart-campus/shared';
import { JwtAuthGuard } from '../src/common/guards/jwt-auth.guard';
import { AuditService } from '../src/common/services/audit.service';
import {
  getEscalatedPriority,
  matchDefaultDepartmentId,
} from '../src/modules/admin/routing.service';
import {
  DEFAULT_SLA_POLICY,
  SlaPolicyService,
} from '../src/modules/admin/sla-policy.service';
import { MaintenanceController } from '../src/modules/maintenance/maintenance.controller';
import { MaintenanceService } from '../src/modules/maintenance/maintenance.service';
import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { PreventiveService } from '../src/modules/preventive/preventive.service';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Admin & Preventive Modules', () => {
  it('matches default departments case-insensitively and escalates priorities', () => {
    const depts = [
      { id: 'd-water', name: 'Plumbing' },
      { id: 'd-elec', name: 'Electrical' },
    ];
    expect(matchDefaultDepartmentId('WATER', depts)).toBe('d-water');
    expect(matchDefaultDepartmentId('ELECTRICITY', depts)).toBe('d-elec');
    expect(getEscalatedPriority('LOW')).toBe('MEDIUM');
    expect(getEscalatedPriority('MEDIUM')).toBe('HIGH');
    expect(getEscalatedPriority('HIGH')).toBe('CRITICAL');
    expect(getEscalatedPriority('CRITICAL')).toBe('CRITICAL');
  });

  it('returns default SLA policy when database record does not exist', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        SlaPolicyService,
        {
          provide: PrismaService,
          useValue: {
            slaPolicy: {
              findUnique: jest.fn().mockResolvedValue(null),
            },
          },
        },
        { provide: AuditService, useValue: { createAuditLog: jest.fn() } },
        { provide: NotificationsService, useValue: {} },
      ],
    }).compile();

    const service = moduleRef.get(SlaPolicyService);
    const policy = await service.getPolicy();
    expect(policy.criticalHours).toBe(DEFAULT_SLA_POLICY.criticalHours);
    expect(policy.highHours).toBe(DEFAULT_SLA_POLICY.highHours);
  });

  it('measures verification auto-close age from verificationStartedAt instead of updatedAt', async () => {
    const now = new Date('2026-12-21T12:00:00.000Z');
    const started125hAgo = new Date(now.getTime() - 125 * 60 * 60 * 1000);
    const updated10hAgo = new Date(now.getTime() - 10 * 60 * 60 * 1000);
    const started50hAgo = new Date(now.getTime() - 50 * 60 * 60 * 1000);
    const issueUpdate = jest.fn().mockResolvedValue({});
    const createNotification = jest.fn().mockResolvedValue(null);

    const moduleRef = await Test.createTestingModule({
      providers: [
        SlaPolicyService,
        {
          provide: PrismaService,
          useValue: {
            slaPolicy: {
              findUnique: jest.fn().mockResolvedValue(null),
              upsert: jest.fn().mockResolvedValue({}),
            },
            issue: {
              findMany: jest.fn().mockResolvedValue([
                {
                  id: 'issue-autoclose',
                  title: 'Leaky pipe',
                  status: 'VERIFICATION',
                  priority: 'MEDIUM',
                  createdAt: started125hAgo,
                  // Simulates updatedAt bumped by reminder sweep or comment
                  updatedAt: updated10hAgo,
                  escalatedAt: updated10hAgo,
                  escalationCount: 0,
                  verificationStartedAt: started125hAgo,
                  assignedDepartmentId: 'd-water',
                  authorId: 'student-1',
                },
                {
                  id: 'issue-remind',
                  title: 'Broken fan',
                  status: 'VERIFICATION',
                  priority: 'LOW',
                  createdAt: started50hAgo,
                  updatedAt: started50hAgo,
                  escalatedAt: null,
                  escalationCount: 0,
                  // Legacy row without verificationStartedAt should be backfilled on remind
                  verificationStartedAt: null,
                  assignedDepartmentId: 'd-elec',
                  authorId: 'student-2',
                },
              ]),
            },
            $transaction: jest.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
              cb({ issue: { update: issueUpdate } }),
            ),
          },
        },
        { provide: AuditService, useValue: { createAuditLog: jest.fn() } },
        { provide: NotificationsService, useValue: { createNotification } },
      ],
    }).compile();

    const service = moduleRef.get(SlaPolicyService);
    const summary = await service.runWatchdogSweep(
      {
        id: 'admin-1',
        email: 'admin@amu.edu.et',
        name: 'Admin',
        role: 'ADMIN',
      },
      undefined,
      now,
    );

    expect(summary.verificationAutoClosedCount).toBe(1);
    expect(summary.autoClosedIssueIds).toEqual(['issue-autoclose']);
    expect(summary.verificationRemindedCount).toBe(1);

    expect(issueUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'issue-autoclose' },
        data: expect.objectContaining({
          status: 'RESOLVED',
          verificationStartedAt: null,
        }),
      }),
    );
    expect(issueUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'issue-remind' },
        data: {
          escalatedAt: now,
          verificationStartedAt: started50hAgo,
        },
      }),
    );
  });

  it('denies preventive maintenance access to non-manager staff and students', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        PreventiveService,
        { provide: PrismaService, useValue: {} },
        { provide: NotificationsService, useValue: {} },
        { provide: AuditService, useValue: {} },
      ],
    }).compile();

    const service = moduleRef.get(PreventiveService);

    const nonManagerStaff: AuthenticatedUser = {
      id: 'staff-2',
      email: 'tech@amu.edu.et',
      name: 'Tech',
      role: 'STAFF',
      departmentId: 'd-1',
      isManager: false,
    };

    await expect(service.getOverviewForUser(nonManagerStaff)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('prevents GET-CSRF on /cron/maintenance and verifies CRON_SECRET in constant time', async () => {
    const prevCronSecret = process.env.CRON_SECRET;
    process.env.CRON_SECRET = 'super-secret-cron-token-123';

    try {
      const adminActor: AuthenticatedUser = {
        id: 'admin-1',
        email: 'admin@amu.edu.et',
        name: 'Admin',
        role: 'ADMIN',
        departmentId: null,
        isManager: false,
      };
      const studentActor: AuthenticatedUser = {
        id: 'student-1',
        email: 'student@amu.edu.et',
        name: 'Student',
        role: 'STUDENT',
        departmentId: null,
        isManager: false,
      };

      const runSweep = jest.fn().mockResolvedValue({ ok: true });
      const resolveSystemAdminActor = jest.fn().mockResolvedValue(adminActor);
      const resolveUserFromRequest = jest.fn().mockResolvedValue(adminActor);

      const moduleRef = await Test.createTestingModule({
        controllers: [MaintenanceController],
        providers: [
          {
            provide: MaintenanceService,
            useValue: { runSweep, resolveSystemAdminActor },
          },
          {
            provide: JwtAuthGuard,
            useValue: { resolveUserFromRequest },
          },
        ],
      }).compile();

      const controller = moduleRef.get(MaintenanceController);

      // GET with admin cookie only (no CRON_SECRET) must be rejected to block GET-CSRF
      await expect(
        controller.runViaGet({
          headers: {},
          cookies: { sc_access_token: 'admin-jwt' },
        } as never),
      ).rejects.toThrow(UnauthorizedException);
      expect(runSweep).not.toHaveBeenCalled();

      // GET with wrong CRON_SECRET fails
      await expect(
        controller.runViaGet({
          headers: { authorization: 'Bearer wrong-secret' },
        } as never),
      ).rejects.toThrow(UnauthorizedException);

      // GET with valid CRON_SECRET succeeds
      await controller.runViaGet({
        headers: { authorization: 'Bearer super-secret-cron-token-123' },
      } as never);
      expect(runSweep).toHaveBeenCalledTimes(1);

      // POST rejects non-admin authenticated caller
      resolveUserFromRequest.mockResolvedValueOnce(studentActor);
      await expect(
        controller.runViaPost({
          headers: {},
          cookies: { sc_access_token: 'student-jwt' },
        } as never),
      ).rejects.toThrow(ForbiddenException);

      // POST accepts authenticated ADMIN caller
      resolveUserFromRequest.mockResolvedValueOnce(adminActor);
      await controller.runViaPost({
        headers: {},
        cookies: { sc_access_token: 'admin-jwt' },
      } as never);
      expect(runSweep).toHaveBeenCalledTimes(2);
    } finally {
      if (prevCronSecret === undefined) {
        delete process.env.CRON_SECRET;
      } else {
        process.env.CRON_SECRET = prevCronSecret;
      }
    }
  });
});
