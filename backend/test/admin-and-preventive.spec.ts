import { ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { AuthenticatedUser } from '@smart-campus/shared';
import { AuditService } from '../src/common/services/audit.service';
import {
  getEscalatedPriority,
  matchDefaultDepartmentId,
} from '../src/modules/admin/routing.service';
import {
  DEFAULT_SLA_POLICY,
  SlaPolicyService,
} from '../src/modules/admin/sla-policy.service';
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
});
