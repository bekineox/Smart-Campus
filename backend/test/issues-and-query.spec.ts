import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { formatDiagnosticWorkLog, type AuthenticatedUser } from '@smart-campus/shared';
import { AuditService } from '../src/common/services/audit.service';
import { CloudinaryService } from '../src/common/services/cloudinary.service';
import { RoutingService } from '../src/modules/admin/routing.service';
import { SystemConfigService } from '../src/modules/admin/system-config.service';
import { CommentCollaborationService } from '../src/modules/issues/comment-collaboration.service';
import { IssueDiscoveryService } from '../src/modules/issues/issue-discovery.service';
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

const unionPresidentUser: AuthenticatedUser = {
  id: 'union-1',
  email: 'union@amu.edu.et',
  name: 'Union President',
  role: 'UNION_PRESIDENT',
  departmentId: null,
  isManager: false,
};

// Minimal valid 1x1 PNG buffer
const TINY_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex',
);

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

  it('builds SLA breach filter excluding resolved, rejected, verification, and blocked issues', () => {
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
    expect(andClauses[1]).toEqual({ activeBlockerReason: null });
    expect(Array.isArray(andClauses[2].OR)).toBe(true);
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
                upvotes: [{ id: 'up-1' }],
                images: [],
                comments: [],
                _count: { upvotes: 4 },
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

    const prisma = moduleRef.get(PrismaService) as unknown as {
      issue: { findUnique: jest.Mock };
    };
    const service = moduleRef.get(IssueService);
    const result = await service.getIssueById('issue-1', studentUser);
    expect(result.id).toBe('issue-1');
    expect((result as { author?: { email?: string } }).author?.email).toBeUndefined();
    expect((result as { upvotes?: unknown }).upvotes).toBeUndefined();
    expect((result as { hasUpvoted?: boolean }).hasUpvoted).toBe(true);
    expect(prisma.issue.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          _count: { select: { upvotes: true } },
          upvotes: { where: { userId: studentUser.id }, select: { id: true } },
        }),
      }),
    );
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

  it('scopes comment image uploads to the caller folder and blocks cross-user IDOR deletions', async () => {
    const cloudinary = new CloudinaryService();
    const uploadImageBuffer = jest
      .spyOn(cloudinary, 'uploadImageBuffer')
      .mockResolvedValue({
        url: 'https://res.cloudinary.com/demo/image/upload/v1/smart-campus/comments/student-1/att-1.png',
        publicId: 'smart-campus/comments/student-1/att-1',
      });
    const deleteImage = jest.spyOn(cloudinary, 'deleteImage').mockResolvedValue();

    const commentFindMany = jest.fn().mockResolvedValue([]);
    const auditCreate = jest.fn();

    const moduleRef = await Test.createTestingModule({
      providers: [
        IssueDiscoveryService,
        {
          provide: PrismaService,
          useValue: {
            comment: { findMany: commentFindMany },
          },
        },
        { provide: CloudinaryService, useValue: cloudinary },
        { provide: AuditService, useValue: { createAuditLog: auditCreate } },
      ],
    }).compile();

    const discovery = moduleRef.get(IssueDiscoveryService);

    // Rejects spoofed hosts, http scheme, and path traversal in Cloudinary URL parsing
    expect(
      cloudinary.extractCommentImagePublicId(
        'https://evilcloudinary.com/demo/image/upload/smart-campus/comments/student-1/att-1.png',
      ),
    ).toBeNull();
    expect(
      cloudinary.extractCommentImagePublicId(
        'http://res.cloudinary.com/demo/image/upload/smart-campus/comments/student-1/att-1.png',
      ),
    ).toBeNull();
    expect(
      cloudinary.extractCommentImagePublicId(
        'https://res.cloudinary.com/demo/image/upload/smart-campus/comments/student-1/../staff-1/att-1.png',
      ),
    ).toBeNull();
    expect(
      cloudinary.isCommentImageOwnedByUser('smart-campus/comments/student-1/att-1', 'student-1'),
    ).toBe(true);
    expect(
      cloudinary.isCommentImageOwnedByUser('smart-campus/comments/student-1/att-1', 'student-2'),
    ).toBe(false);

    // UNION_PRESIDENT lacks comments:create
    await expect(
      discovery.uploadCommentImage(
        { size: TINY_PNG_BUFFER.length, mimetype: 'image/png', buffer: TINY_PNG_BUFFER },
        unionPresidentUser,
      ),
    ).rejects.toThrow(ForbiddenException);

    // STUDENT upload goes into per-user folder
    const uploaded = await discovery.uploadCommentImage(
      { size: TINY_PNG_BUFFER.length, mimetype: 'image/png', buffer: TINY_PNG_BUFFER },
      studentUser,
    );
    expect(uploadImageBuffer).toHaveBeenCalledWith(
      TINY_PNG_BUFFER,
      'smart-campus/comments/student-1',
    );
    expect(uploaded[0].publicId).toBe('smart-campus/comments/student-1/att-1');

    // Cross-user IDOR delete attempt by another user is blocked
    const otherStudent: AuthenticatedUser = { ...studentUser, id: 'student-2' };
    await expect(
      discovery.deleteCommentImage(uploaded[0].url, otherStudent),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      discovery.deleteCommentImage(uploaded[0].url, unionPresidentUser),
    ).rejects.toThrow(ForbiddenException);
    expect(deleteImage).not.toHaveBeenCalled();

    // Linked comment check catches transformed URL variants for the same publicId
    commentFindMany.mockResolvedValueOnce([
      {
        id: 'c-1',
        imageUrl: uploaded[0].url,
      },
    ]);
    await expect(
      discovery.deleteCommentImage(
        'https://res.cloudinary.com/demo/image/upload/w_320/smart-campus/comments/student-1/att-1.webp',
        studentUser,
      ),
    ).rejects.toThrow(ConflictException);
    expect(deleteImage).not.toHaveBeenCalled();

    // Owner can delete their own unlinked pending attachment
    commentFindMany.mockResolvedValueOnce([]);
    const removed = await discovery.deleteCommentImage(uploaded[0].url, studentUser);
    expect(removed).toEqual({
      success: true,
      publicId: 'smart-campus/comments/student-1/att-1',
    });
    expect(deleteImage).toHaveBeenCalledWith('smart-campus/comments/student-1/att-1');
  });

  it('prevents attaching external URLs or another user pending comment upload in createComment/updateComment', async () => {
    const cloudinary = new CloudinaryService();
    const commentCreate = jest.fn().mockResolvedValue({
      id: 'c-new',
      content: 'Photo update',
      imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/smart-campus/comments/student-1/mine.png',
      author: { id: 'student-1', name: 'Student One', role: 'STUDENT' },
    });
    const commentUpdate = jest.fn().mockResolvedValue({
      id: 'c-existing',
      content: 'Edited text',
      imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/smart-campus/comments/legacy.png',
      author: { id: 'student-1', name: 'Student One', role: 'STUDENT' },
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        IssueService,
        {
          provide: PrismaService,
          useValue: {
            issue: {
              findUnique: jest.fn().mockResolvedValue({
                id: 'issue-1',
                title: 'Broken pipe',
                authorId: 'student-1',
                assignedDepartmentId: null,
                assignedStaffId: null,
                status: 'REPORTED',
                priority: 'LOW',
                helpers: [],
              }),
            },
            comment: {
              create: commentCreate,
              findUnique: jest.fn().mockResolvedValue({
                id: 'c-existing',
                issueId: 'issue-1',
                authorId: 'student-1',
                content: 'Old text',
                isInternal: false,
                imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/smart-campus/comments/legacy.png',
              }),
              update: commentUpdate,
            },
          },
        },
        { provide: CloudinaryService, useValue: cloudinary },
        { provide: AuditService, useValue: { createAuditLog: jest.fn() } },
        { provide: NotificationsService, useValue: { createNotification: jest.fn() } },
        { provide: RoutingService, useValue: {} },
        { provide: SystemConfigService, useValue: {} },
        { provide: WorkBlockerService, useValue: {} },
        { provide: IssueImpactService, useValue: {} },
        {
          provide: CommentCollaborationService,
          useValue: { notifyIssueCommentStakeholders: jest.fn().mockResolvedValue(undefined) },
        },
      ],
    }).compile();

    const service = moduleRef.get(IssueService);

    await expect(
      service.createComment('issue-1', studentUser, {
        content: 'Tracker',
        imageUrl: 'https://evil.example/pixel.png',
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.createComment('issue-1', studentUser, {
        content: 'Hijacked',
        imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/smart-campus/comments/student-2/theirs.png',
      }),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.updateComment('issue-1', 'c-existing', studentUser, {
        imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/smart-campus/comments/student-2/theirs.png',
      }),
    ).rejects.toThrow(ForbiddenException);

    // Keeping existing legacy image when editing text still succeeds
    await service.updateComment('issue-1', 'c-existing', studentUser, {
      content: 'Edited text',
    });
    expect(commentUpdate).toHaveBeenCalled();

    // Attaching own uploaded comment image succeeds
    await service.createComment('issue-1', studentUser, {
      content: 'Photo update',
      imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/smart-campus/comments/student-1/mine.png',
    });
    expect(commentCreate).toHaveBeenCalled();
  });

  it('fails closed in buildIssuesWhereClause for UNION_PRESIDENT and managers without departmentId', async () => {
    expect(buildIssuesWhereClause(unionPresidentUser, {})).toEqual({
      id: '__unauthorized_role__',
    });

    const managerWithoutDept: AuthenticatedUser = {
      ...staffUser,
      isManager: true,
      departmentId: null,
    };
    expect(buildIssuesWhereClause(managerWithoutDept, {})).toEqual({
      id: '__no_department__',
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        IssueService,
        { provide: PrismaService, useValue: { issue: { count: jest.fn(), findMany: jest.fn() } } },
        { provide: CloudinaryService, useValue: {} },
        { provide: AuditService, useValue: { createAuditLog: jest.fn() } },
        { provide: NotificationsService, useValue: {} },
        { provide: RoutingService, useValue: {} },
        { provide: SystemConfigService, useValue: {} },
        { provide: WorkBlockerService, useValue: {} },
        { provide: IssueImpactService, useValue: {} },
        { provide: CommentCollaborationService, useValue: {} },
      ],
    }).compile();

    const issueService = moduleRef.get(IssueService);
    await expect(issueService.listIssues(unionPresidentUser, {})).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('blocks UNION_PRESIDENT and scopes STAFF location-history + internal diagnostic summaries', async () => {
    const issueFindMany = jest.fn().mockResolvedValue([
      {
        id: 'res-assigned',
        title: 'Fixed breaker in Lab 204',
        category: 'ELECTRICITY',
        status: 'RESOLVED',
        priority: 'HIGH',
        location: 'Science Building — Lab 204',
        latitude: null,
        longitude: null,
        authorId: 'student-1',
        assignedDepartmentId: 'dept-elec',
        assignedStaffId: 'staff-1',
        helpers: [],
        supportVotesCount: 2,
        affectedStudentsCount: 4,
        afterImageUrl: null,
        createdAt: new Date('2026-01-01T00:00:00Z'),
        updatedAt: new Date('2026-01-02T00:00:00Z'),
        assignedDepartment: { name: 'Electrical' },
        upvotes: [],
      },
      {
        id: 'res-other',
        title: 'Other tech ticket in Lab 204',
        category: 'ELECTRICITY',
        status: 'RESOLVED',
        priority: 'LOW',
        location: 'Science Building — Lab 204',
        latitude: null,
        longitude: null,
        authorId: 'student-1',
        assignedDepartmentId: 'dept-elec',
        assignedStaffId: 'staff-other',
        helpers: [],
        supportVotesCount: 1,
        affectedStudentsCount: 1,
        afterImageUrl: null,
        createdAt: new Date('2026-01-01T00:00:00Z'),
        updatedAt: new Date('2026-01-02T00:00:00Z'),
        assignedDepartment: { name: 'Electrical' },
        upvotes: [],
      },
    ]);
    const commentFindMany = jest.fn().mockResolvedValue([
      {
        issueId: 'res-assigned',
        content: formatDiagnosticWorkLog({
          rootCause: 'Tripped breaker',
          actionTaken: 'Replaced fuse',
          safetyTested: true,
        }),
      },
    ]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        IssueDiscoveryService,
        {
          provide: PrismaService,
          useValue: {
            issue: { findMany: issueFindMany },
            comment: { findMany: commentFindMany },
          },
        },
        { provide: CloudinaryService, useValue: new CloudinaryService() },
        { provide: AuditService, useValue: { createAuditLog: jest.fn() } },
      ],
    }).compile();

    const discovery = moduleRef.get(IssueDiscoveryService);

    await expect(
      discovery.getLocationHistory(unionPresidentUser, { location: 'Science Building Lab 204' }),
    ).rejects.toThrow(ForbiddenException);

    const staffHistory = await discovery.getLocationHistory(staffUser, {
      location: 'Science Building Lab 204',
    });

    // Query is role-scoped via buildIssuesWhereClause
    expect(issueFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.arrayContaining([
            expect.objectContaining({
              OR: expect.any(Array),
            }),
          ]),
        }),
      }),
    );

    // Only internal-eligible resolved issues are queried for diagnostic logs
    expect(commentFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          issueId: { in: ['res-assigned'] },
        }),
      }),
    );

    const assignedEntry = staffHistory.recentResolved.find((r) => r.id === 'res-assigned') as
      | Record<string, unknown>
      | undefined;
    const otherEntry = staffHistory.recentResolved.find((r) => r.id === 'res-other') as
      | Record<string, unknown>
      | undefined;
    expect(assignedEntry?.diagnosticSummary).toBeDefined();
    expect(assignedEntry?.assignedStaffId).toBeUndefined();
    expect(assignedEntry?.authorId).toBeUndefined();
    expect(otherEntry?.diagnosticSummary).toBeUndefined();
  });

  it('blocks STAFF managers without departmentId from assigning technicians or helpers', async () => {
    const userFindFirst = jest.fn().mockResolvedValue(null);
    const userFindMany = jest.fn().mockResolvedValue([]);
    const issueUpdate = jest.fn();

    const moduleRef = await Test.createTestingModule({
      providers: [
        IssueService,
        {
          provide: PrismaService,
          useValue: {
            issue: {
              findUnique: jest.fn().mockResolvedValue({
                id: 'issue-mgr-1',
                title: 'Lab AC fault',
                status: 'ASSIGNED',
                priority: 'MEDIUM',
                assignedDepartmentId: 'dept-elec',
                assignedStaffId: 'mgr-nodept',
                images: [],
                helpers: [],
              }),
              update: issueUpdate,
            },
            user: {
              findFirst: userFindFirst,
              findMany: userFindMany,
            },
          },
        },
        { provide: CloudinaryService, useValue: new CloudinaryService() },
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
    const managerNoDept: AuthenticatedUser = {
      id: 'mgr-nodept',
      email: 'mgr@amu.edu.et',
      name: 'Unassigned Manager',
      role: 'STAFF',
      departmentId: null,
      isManager: true,
    };

    const targetTechUuid = '11111111-1111-4111-8111-111111111111';
    const targetHelperUuid = '22222222-2222-4222-8222-222222222222';

    await expect(
      service.updateIssue(
        'issue-mgr-1',
        { assignedStaffId: targetTechUuid },
        [],
        managerNoDept,
        { headers: {}, ip: '127.0.0.1' } as never,
      ),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.updateIssue(
        'issue-mgr-1',
        { helperStaffIds: [targetHelperUuid] },
        [],
        managerNoDept,
        { headers: {}, ip: '127.0.0.1' } as never,
      ),
    ).rejects.toThrow(ForbiddenException);

    // Neither Prisma user query nor issue update should ever run without a departmentId
    expect(userFindFirst).not.toHaveBeenCalled();
    expect(userFindMany).not.toHaveBeenCalled();
    expect(issueUpdate).not.toHaveBeenCalled();
  });

  it('enforces workflow state guards and manager-only priority updates on updateIssue and updateStatus', async () => {
    const clearBlockerOnTerminalTransition = jest.fn().mockResolvedValue(undefined);
    const issueFindUnique = jest.fn();
    const issueUpdate = jest.fn().mockResolvedValue({
      id: 'issue-wf-1',
      title: 'Broken Fan',
      category: 'ELECTRICITY',
      location: 'Main Hall',
      status: 'RESOLVED',
      priority: 'HIGH',
      authorId: 'stu-1',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: 'tech-1',
      helpers: [],
      upvotes: [],
      images: [],
    });

    const mockTx = {
      issue: { update: issueUpdate },
      auditLog: { create: jest.fn().mockResolvedValue({}) },
      issueHelper: { deleteMany: jest.fn(), createMany: jest.fn() },
      issueImage: { deleteMany: jest.fn(), createMany: jest.fn() },
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        IssueService,
        {
          provide: PrismaService,
          useValue: {
            issue: {
              findUnique: issueFindUnique,
              update: issueUpdate,
            },
            department: {
              findFirst: jest.fn().mockResolvedValue({ id: 'dept-1' }),
            },
            user: {
              findFirst: jest.fn().mockResolvedValue({ id: 'tech-1' }),
            },
            $transaction: jest.fn(async (cb: (tx: typeof mockTx) => Promise<unknown>) => cb(mockTx)),
          },
        },
        { provide: CloudinaryService, useValue: new CloudinaryService() },
        { provide: AuditService, useValue: { createAuditLog: jest.fn() } },
        { provide: NotificationsService, useValue: { createNotification: jest.fn() } },
        { provide: RoutingService, useValue: {} },
        { provide: SystemConfigService, useValue: {} },
        {
          provide: WorkBlockerService,
          useValue: { clearBlockerOnTerminalTransition },
        },
        { provide: IssueImpactService, useValue: {} },
        { provide: CommentCollaborationService, useValue: {} },
      ],
    }).compile();

    const service = moduleRef.get(IssueService);
    const techUser: AuthenticatedUser = {
      id: 'tech-1',
      email: 'tech@amu.edu.et',
      name: 'Tech One',
      role: 'STAFF',
      departmentId: 'dept-1',
      isManager: false,
    };
    const mgrUser: AuthenticatedUser = {
      id: 'mgr-1',
      email: 'mgr@amu.edu.et',
      name: 'Dept Manager',
      role: 'STAFF',
      departmentId: 'dept-1',
      isManager: true,
    };
    const adminUser: AuthenticatedUser = {
      id: 'adm-1',
      email: 'admin@amu.edu.et',
      name: 'Campus Admin',
      role: 'ADMIN',
      departmentId: null,
      isManager: false,
    };
    const req = { headers: {}, ip: '127.0.0.1' } as never;

    // 1. Non-manager STAFF lead cannot change priority
    issueFindUnique.mockResolvedValue({
      id: 'issue-wf-1',
      status: 'IN_PROGRESS',
      priority: 'LOW',
      afterImageUrl: 'https://res.cloudinary.com/demo/image/upload/after.jpg',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: 'tech-1',
      helpers: [],
      images: [],
    });
    await expect(
      service.updateIssue('issue-wf-1', { priority: 'CRITICAL' }, [], techUser, req),
    ).rejects.toThrow(ForbiddenException);

    // 2. STAFF cannot set status: VERIFICATION via updateIssue without an after photo
    issueFindUnique.mockResolvedValue({
      id: 'issue-wf-1',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      afterImageUrl: null,
      assignedDepartmentId: 'dept-1',
      assignedStaffId: 'tech-1',
      helpers: [],
      images: [],
    });
    await expect(
      service.updateIssue('issue-wf-1', { status: 'VERIFICATION' }, [], techUser, req),
    ).rejects.toThrow(BadRequestException);

    // 3. STAFF cannot directly set status: RESOLVED via updateIssue or updateStatus
    issueFindUnique.mockResolvedValue({
      id: 'issue-wf-1',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      afterImageUrl: 'https://res.cloudinary.com/demo/image/upload/after.jpg',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: 'tech-1',
      helpers: [],
      images: [],
    });
    await expect(
      service.updateIssue('issue-wf-1', { status: 'RESOLVED' }, [], mgrUser, req),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.updateStatus('issue-wf-1', mgrUser, { status: 'RESOLVED' }, req),
    ).rejects.toThrow(ForbiddenException);

    // 4. STAFF cannot reject a VERIFICATION ticket or reopen a RESOLVED ticket via updateIssue
    issueFindUnique.mockResolvedValue({
      id: 'issue-wf-1',
      status: 'VERIFICATION',
      priority: 'MEDIUM',
      afterImageUrl: 'https://res.cloudinary.com/demo/image/upload/after.jpg',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: 'tech-1',
      helpers: [],
      images: [],
    });
    await expect(
      service.updateIssue('issue-wf-1', { status: 'REJECTED' }, [], mgrUser, req),
    ).rejects.toThrow(BadRequestException);

    issueFindUnique.mockResolvedValue({
      id: 'issue-wf-1',
      status: 'RESOLVED',
      priority: 'MEDIUM',
      afterImageUrl: 'https://res.cloudinary.com/demo/image/upload/after.jpg',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: 'tech-1',
      helpers: [],
      images: [],
    });
    await expect(
      service.updateIssue('issue-wf-1', { status: 'IN_PROGRESS' }, [], mgrUser, req),
    ).rejects.toThrow(BadRequestException);

    expect(issueUpdate).not.toHaveBeenCalled();

    // 5. STAFF manager CAN update priority, and ADMIN resolving via updateIssue clears active blockers
    issueFindUnique.mockResolvedValue({
      id: 'issue-wf-1',
      title: 'Broken Fan',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: 'tech-1',
      helpers: [],
      images: [],
    });
    await service.updateIssue('issue-wf-1', { priority: 'HIGH' }, [], mgrUser, req);
    expect(issueUpdate).toHaveBeenCalledTimes(1);

    await service.updateIssue('issue-wf-1', { status: 'RESOLVED' }, [], adminUser, req);
    expect(clearBlockerOnTerminalTransition).toHaveBeenCalledWith(
      'issue-wf-1',
      'RESOLVED',
      'Broken Fan',
      adminUser,
      req,
      false,
    );
  });

  it('denormalizes active blockers onto Issue and reads them without scanning AuditLog', async () => {
    const issueFindMany = jest.fn().mockResolvedValue([
      {
        id: 'issue-b1',
        status: 'IN_PROGRESS',
        activeBlockerReason: 'WAITING_PARTS',
        activeBlockerEtaNote: 'Arriving Tue 10 AM',
        activeBlockerSetAt: new Date('2026-12-20T08:00:00.000Z'),
        activeBlockerSetById: 'tech-1',
        activeBlockerSetByName: 'Alex Tech',
      },
      {
        id: 'issue-b2',
        status: 'VERIFICATION',
        activeBlockerReason: 'WAITING_PARTS',
        activeBlockerEtaNote: 'Should be hidden',
        activeBlockerSetAt: new Date('2026-12-20T08:00:00.000Z'),
        activeBlockerSetById: 'tech-1',
        activeBlockerSetByName: 'Alex Tech',
      },
    ]);
    const issueFindUnique = jest.fn().mockResolvedValue({
      id: 'issue-b1',
      title: 'Pump fault',
      status: 'IN_PROGRESS',
      authorId: 'student-1',
      assignedDepartmentId: 'dept-water',
      assignedStaffId: 'tech-1',
      helpers: [],
      activeBlockerReason: null,
    });
    const issueUpdate = jest.fn().mockResolvedValue({});
    const auditCreate = jest.fn().mockResolvedValue({});
    const auditFindMany = jest.fn();
    const auditFindFirst = jest.fn();

    const prismaMock = {
      issue: {
        findMany: issueFindMany,
        findUnique: issueFindUnique,
        update: issueUpdate,
      },
      auditLog: {
        create: auditCreate,
        findMany: auditFindMany,
        findFirst: auditFindFirst,
      },
      $transaction: jest.fn((cb: (tx: unknown) => unknown) => cb(prismaMock)),
    };

    const notificationsMock = {
      createNotification: jest.fn().mockResolvedValue(undefined),
      notifyDepartmentManagers: jest.fn().mockResolvedValue(undefined),
      notifyAdmins: jest.fn().mockResolvedValue(undefined),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        WorkBlockerService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: NotificationsService, useValue: notificationsMock },
      ],
    }).compile();

    const blockerService = moduleRef.get(WorkBlockerService);

    // Reading blockers queries Issue directly and never touches AuditLog
    const map = await blockerService.getLatestBlockersForIssues(['issue-b1', 'issue-b2']);
    expect(map.get('issue-b1')).toEqual({
      reason: 'WAITING_PARTS',
      label: 'Waiting for Spare Parts',
      etaNote: 'Arriving Tue 10 AM',
      setAt: '2026-12-20T08:00:00.000Z',
      setById: 'tech-1',
      setByName: 'Alex Tech',
    });
    expect(map.get('issue-b2')).toBeNull();
    expect(auditFindMany).not.toHaveBeenCalled();
    expect(auditFindFirst).not.toHaveBeenCalled();

    // Setting a blocker persists denormalized fields on Issue + append-only AuditLog
    const techUser: AuthenticatedUser = {
      id: 'tech-1',
      name: 'Alex Tech',
      email: 'tech@campus.edu',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-water',
    };
    const created = await blockerService.setIssueBlocker(
      'issue-b1',
      { reason: 'EXTERNAL_VENDOR', etaNote: '  Vendor Thu 2 PM  ' },
      techUser,
    );
    expect(created).toMatchObject({
      reason: 'EXTERNAL_VENDOR',
      etaNote: 'Vendor Thu 2 PM',
      setById: 'tech-1',
      setByName: 'Alex Tech',
    });
    expect(issueUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'issue-b1' },
        data: expect.objectContaining({
          activeBlockerReason: 'EXTERNAL_VENDOR',
          activeBlockerEtaNote: 'Vendor Thu 2 PM',
          activeBlockerSetById: 'tech-1',
          activeBlockerSetByName: 'Alex Tech',
        }),
      }),
    );
    expect(auditCreate).toHaveBeenCalledTimes(1);

    // Clearing a blocker nulls out denormalized columns on Issue
    issueUpdate.mockClear();
    const cleared = await blockerService.setIssueBlocker('issue-b1', { reason: null }, techUser);
    expect(cleared).toBeNull();
    expect(issueUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'issue-b1' },
        data: expect.objectContaining({
          activeBlockerReason: null,
          activeBlockerEtaNote: null,
          activeBlockerSetAt: null,
          activeBlockerSetById: null,
          activeBlockerSetByName: null,
        }),
      }),
    );

    // Terminal transition with hadActiveBlocker=false skips both Issue update and AuditLog write
    issueUpdate.mockClear();
    auditCreate.mockClear();
    await blockerService.clearBlockerOnTerminalTransition(
      'issue-b1',
      'VERIFICATION',
      'Pump fault',
      techUser,
      undefined,
      false,
    );
    expect(issueUpdate).not.toHaveBeenCalled();
    expect(auditCreate).not.toHaveBeenCalled();
  });

  it('bounds and prunes IssueDiscoveryService typingStore and broadens findDuplicates with FTS/pg_trgm fallback', async () => {
    const queryRaw = jest.fn().mockResolvedValue([
      {
        id: 'dup-1',
        title: 'Water leak in Dorm A',
        description: 'Pipe leaking near sink',
        status: 'IN_PROGRESS',
        location: 'Dormitory Block A - Room 101',
        latitude: null,
        longitude: null,
        supportVotesCount: 3,
        affectedStudentsCount: 2,
        hasUpvoted: false,
        ftsRank: 0.7,
        titleSim: 0.82,
        locationSim: 0.65,
      },
    ]);
    const issueFindMany = jest.fn().mockResolvedValue([]);

    const discovery = new IssueDiscoveryService(
      {
        $queryRaw: queryRaw,
        issue: { findMany: issueFindMany },
      } as never,
      {} as never,
    );

    // UNION_PRESIDENT remains blocked; STAFF/ADMIN can check duplicates
    await expect(
      discovery.findDuplicates(unionPresidentUser, { title: 'Water leak' }),
    ).rejects.toThrow(ForbiddenException);

    const staffMatches = await discovery.findDuplicates(staffUser, {
      title: 'Water leak in Dorm A',
      location: 'Dormitory Block A',
    });
    expect(queryRaw).toHaveBeenCalledTimes(1);
    expect(issueFindMany).not.toHaveBeenCalled();
    expect(staffMatches).toHaveLength(1);
    expect(staffMatches[0]).toMatchObject({ id: 'dup-1', hasUpvoted: false });

    // Falls back cleanly to Prisma query if pg_trgm/FTS throws
    queryRaw.mockRejectedValueOnce(new Error('function similarity does not exist'));
    issueFindMany.mockResolvedValue([
      {
        id: 'dup-fallback',
        title: 'Water leak in Dorm A',
        description: 'Pipe leaking',
        status: 'REPORTED',
        location: 'Dormitory Block A - Room 102',
        latitude: null,
        longitude: null,
        supportVotesCount: 1,
        affectedStudentsCount: 1,
        upvotes: [],
      },
    ]);
    const fallbackMatches = await discovery.findDuplicates(
      { id: 'admin-1', email: 'admin@amu.edu.et', name: 'Admin', role: 'ADMIN' },
      {
        title: 'Water leak in Dorm A',
        location: 'Dormitory Block A',
      },
    );
    expect(issueFindMany).toHaveBeenCalled();
    expect(fallbackMatches[0].id).toBe('dup-fallback');

    // Prune expired typing entries and enforce MAX_TYPING_ISSUES (500) cap
    const store = (
      discovery as unknown as {
        typingStore: Map<string, Map<string, { userId: string; userName: string; isInternal: boolean; expiresAt: number }>>;
      }
    ).typingStore;
    const now = 10_000;
    for (let i = 0; i < 510; i += 1) {
      store.set(
        `iss-${i}`,
        new Map([
          [
            `u-${i}`,
            {
              userId: `u-${i}`,
              userName: `User ${i}`,
              isInternal: false,
              expiresAt: i < 5 ? now - 1 : now + 4_000,
            },
          ],
        ]),
      );
    }

    const removed = discovery.pruneExpiredTypingEntries(now);
    expect(removed).toBe(10); // 5 expired + 5 oldest active over 500 cap
    expect(store.size).toBe(500);
    expect(store.has('iss-0')).toBe(false);
    expect(store.has('iss-509')).toBe(true);
  });
});
