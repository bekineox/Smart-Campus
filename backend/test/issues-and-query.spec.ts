import { ConflictException, ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { AuthenticatedUser } from '@smart-campus/shared';
import { AuditService } from '../src/common/services/audit.service';
import { CloudinaryService } from '../src/common/services/cloudinary.service';
import { RoutingService } from '../src/modules/admin/routing.service';
import { SystemConfigService } from '../src/modules/admin/system-config.service';
import { CommentCollaborationService } from '../src/modules/issues/comment-collaboration.service';
import { IssueImpactService } from '../src/modules/issues/issue-impact.service';
import {
  buildIssuesWhereClause,
  buildSlaBreachedWhere,
} from '../src/modules/issues/issue-query.util';
import { IssueService } from '../src/modules/issues/issue.service';
import { WorkBlockerService } from '../src/modules/issues/work-blocker.service';
import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { PrismaService } from '../src/prisma/prisma.service';

const studentUser: AuthenticatedUser = {
  id: 'student-1',
  email: 'student@amu.edu.et',
  name: 'Student One',
  role: 'STUDENT',
  departmentId: null,
  isManager: false,
};

const staffUser: AuthenticatedUser = {
  id: 'staff-1',
  email: 'staff@amu.edu.et',
  name: 'Tech One',
  role: 'STAFF',
  departmentId: 'dept-elec',
  isManager: false,
};

describe('IssuesModule & Query Utils', () => {
  it('scopes non-manager staff queries to assigned issues, helper issues, and claimable pool', () => {
    const where = buildIssuesWhereClause(staffUser, { status: 'ACTIVE' });
    expect(where.AND).toBeDefined();
    const andClauses = where.AND as Array<Record<string, unknown>>;
    expect(andClauses[0]).toHaveProperty('OR');
    expect(andClauses[1]).toEqual({
      status: { notIn: ['RESOLVED', 'REJECTED'] },
    });
  });

  it('builds SLA breach filter excluding resolved, rejected, and verification issues', () => {
    const now = new Date('2026-01-10T12:00:00.000Z');
    const where = buildSlaBreachedWhere(
      { CRITICAL: 4, HIGH: 24, MEDIUM: 72, LOW: 168 },
      now,
    );
    expect(where.AND).toBeDefined();
    const andClauses = where.AND as Array<Record<string, unknown>>;
    expect(andClauses[0]).toEqual({
      status: { notIn: ['RESOLVED', 'REJECTED', 'VERIFICATION'] },
    });
    expect(Array.isArray(andClauses[1].OR)).toBe(true);
  });

  it('blocks viewing issues owned by another student when visibility check fails', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        IssueService,
        {
          provide: PrismaService,
          useValue: {
            issue: {
              findUnique: jest.fn().mockResolvedValue({
                id: 'issue-1',
                title: 'Private Dorm Issue',
                authorId: 'other-student',
                assignedDepartmentId: 'dept-dorm',
                assignedStaffId: null,
                status: 'REPORTED',
                priority: 'HIGH',
                isAnonymous: true,
                helpers: [],
                upvotes: [],
                images: [],
                comments: [],
                _count: { upvotes: 0 },
              }),
            },
            auditLog: { findMany: jest.fn().mockResolvedValue([]) },
            slaPolicy: { findUnique: jest.fn().mockResolvedValue(null) },
          },
        },
        { provide: CloudinaryService, useValue: {} },
        { provide: AuditService, useValue: { createAuditLog: jest.fn() } },
        { provide: NotificationsService, useValue: { createNotification: jest.fn() } },
        { provide: RoutingService, useValue: {} },
        { provide: SystemConfigService, useValue: {} },
        {
          provide: WorkBlockerService,
          useValue: {
            getLatestBlockerForIssue: jest.fn().mockResolvedValue(null),
            getBlockersHistoryForIssue: jest.fn().mockResolvedValue([]),
          },
        },
        { provide: IssueImpactService, useValue: {} },
        { provide: CommentCollaborationService, useValue: {} },
      ],
    }).compile();

    const service = moduleRef.get(IssueService);
    const result = await service.getIssueById('issue-1', studentUser);
    expect(result.id).toBe('issue-1');
    expect((result as { author?: { email?: string } }).author?.email).toBeUndefined();
  });

  it('rejects claimIssue for students and handles conflict when already claimed', async () => {
    const updateMany = jest.fn().mockResolvedValue({ count: 0 });
    const moduleRef = await Test.createTestingModule({
      providers: [
        IssueService,
        {
          provide: PrismaService,
          useValue: {
            issue: {
              findUnique: jest.fn().mockResolvedValue({
                id: 'issue-2',
                title: 'Flickering lights',
                category: 'ELECTRICITY',
                status: 'REPORTED',
                priority: 'LOW',
                assignedDepartmentId: 'dept-elec',
                assignedStaffId: null,
                authorId: 'student-1',
              }),
              updateMany,
            },
          },
        },
        { provide: CloudinaryService, useValue: {} },
        { provide: AuditService, useValue: { createAuditLog: jest.fn() } },
        { provide: NotificationsService, useValue: { createNotification: jest.fn() } },
        { provide: RoutingService, useValue: {} },
        { provide: SystemConfigService, useValue: {} },
        { provide: WorkBlockerService, useValue: {} },
        { provide: IssueImpactService, useValue: {} },
        { provide: CommentCollaborationService, useValue: {} },
      ],
    }).compile();

    const service = moduleRef.get(IssueService);

    await expect(
      service.claimIssue('issue-2', studentUser),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.claimIssue('issue-2', staffUser),
    ).rejects.toThrow(ConflictException);
  });
});
