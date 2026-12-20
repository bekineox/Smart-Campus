import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { IssueStatus, Priority, Prisma } from '@prisma/client';
import type { Request } from 'express';
import {
  buildAffectedBreakdown,
  canAccessIssueWorkspace,
  canClaimIssue,
  canExecuteIssueWork,
  canUpdateIssue,
  canViewInternalIssueData,
  canViewIssue,
  canViewParticipantEmails,
  CLAIMABLE_POOL_STATUSES,
  CLEARED_BLOCKER_DATA,
  CreateCommentSchema,
  CreateIssueSchema,
  EscalateIssueSchema,
  formatDiagnosticWorkLog,
  formatIssueAuditLogsToWorkLogs,
  getIssueExecuteForbiddenMessage,
  getIssueUpdateForbiddenMessage,
  hasDiagnosticContent,
  hasPermission,
  isBlockerEligibleStatus,
  omitActiveBlockerFields,
  omitEmail,
  parseBlockerFromIssue,
  sanitizeIssueParticipants,
  slaPolicyToTargetMap,
  StudentUpdateIssueSchema,
  UpdateCommentSchema,
  UpdateIssueSchema,
  UpdateIssueStatusSchema,
  VerifyIssueSchema,
  WithdrawIssueSchema,
  type AuthenticatedUser,
  type IssueAuditLogRecord,
} from '@smart-campus/shared';
import { AuditService } from '../../common/services/audit.service';
import {
  CloudinaryService,
  type CloudinaryUploadResult,
} from '../../common/services/cloudinary.service';
import { getClientIp, getUserAgent } from '../../common/utils/request-meta';
import {
  MAX_ISSUE_IMAGES,
  UploadValidationError,
  validateMulterImageFile,
  type UploadedFileLike,
} from '../../common/utils/upload-validation';
import { PrismaService } from '../../prisma/prisma.service';
import { getEscalatedPriority, RoutingService } from '../admin/routing.service';
import { SystemConfigService } from '../admin/system-config.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CommentCollaborationService } from './comment-collaboration.service';
import { IssueImpactService } from './issue-impact.service';
import {
  buildIssuesWhereClause,
  buildSlaBreachedWhere,
  type IssueListQueryParams,
} from './issue-query.util';
import { WorkBlockerService } from './work-blocker.service';

export const issueInclude = {
  author: { select: { name: true, email: true } },
  assignedDepartment: true,
  assignedStaff: {
    select: { id: true, name: true, email: true, availability: true, specialty: true },
  },
  helpers: {
    include: {
      user: {
        select: { id: true, name: true, email: true, availability: true, specialty: true },
      },
    },
  },
  _count: { select: { upvotes: true } },
  images: true,
};

const buildUpdateIssueInclude = (userId: string) => ({
  author: { select: { name: true, email: true } },
  assignedDepartment: true,
  assignedStaff: {
    select: { id: true, name: true, email: true, availability: true, specialty: true },
  },
  helpers: {
    include: {
      user: {
        select: { id: true, name: true, email: true, availability: true, specialty: true },
      },
    },
  },
  _count: { select: { upvotes: true } },
  upvotes: {
    where: { userId },
    select: { id: true },
  },
  images: true,
});

type ExistingIssueWithRelations = Prisma.IssueGetPayload<{
  include: { images: true; helpers: { select: { userId: true } } };
}>;

const STUDENT_EDITABLE_FIELDS = new Set([
  'title',
  'description',
  'category',
  'location',
  'priority',
]);

@Injectable()
export class IssueService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cloudinary: CloudinaryService,
    private readonly auditService: AuditService,
    private readonly notifications: NotificationsService,
    private readonly routingService: RoutingService,
    private readonly systemConfigService: SystemConfigService,
    private readonly workBlockerService: WorkBlockerService,
    private readonly impactService: IssueImpactService,
    private readonly commentCollab: CommentCollaborationService,
  ) {}

  async listIssues(
    user: AuthenticatedUser,
    query: IssueListQueryParams & {
      sortBy?: string;
      sortOrder?: string;
      limit?: string;
      page?: string;
      includeCounts?: string;
    },
  ) {
    if (!canAccessIssueWorkspace(user)) {
      throw new ForbiddenException('You do not have permission to view issues.');
    }

    const parsedLimit = Number.parseInt(query.limit || '50', 10);
    const limit = Math.min(Math.max(Number.isNaN(parsedLimit) ? 50 : parsedLimit, 1), 100);
    const parsedPage = Number.parseInt(query.page || '1', 10);
    const page = Math.max(Number.isNaN(parsedPage) ? 1 : parsedPage, 1);
    const skip = (page - 1) * limit;

    const validSortBy = [
      'impactLevel',
      'affectedStudentsCount',
      'supportVotesCount',
      'createdAt',
      'priority',
    ] as const;
    const isValidSortBy = (v: string | undefined): v is (typeof validSortBy)[number] =>
      v !== undefined && validSortBy.includes(v as (typeof validSortBy)[number]);

    const sortBy = query.sortBy || undefined;
    const order = query.sortOrder === 'asc' ? 'asc' : 'desc';
    const needSlaTargets = query.breached === 'true' || query.includeCounts === 'true';

    const slaPolicyRow = needSlaTargets
      ? await this.prisma.slaPolicy.findUnique({ where: { id: 'default' } }).catch(() => null)
      : null;
    const slaTargets = slaPolicyToTargetMap(slaPolicyRow);

    const where = buildIssuesWhereClause(user, query, slaTargets);

    const orderBy: Prisma.IssueOrderByWithRelationInput[] =
      sortBy === 'priority'
        ? [{ priority: order }, { createdAt: 'asc' }]
        : isValidSortBy(sortBy) && sortBy !== 'createdAt'
          ? [{ [sortBy]: order }, { createdAt: 'desc' }]
          : [{ createdAt: isValidSortBy(sortBy) ? order : 'desc' }];

    const includeEmails = canViewParticipantEmails(user);
    const includeCounts = query.includeCounts === 'true';
    const baseRoleWhere = includeCounts
      ? buildIssuesWhereClause(user, {}, slaTargets)
      : {};

    const combineWhere = (...extra: Prisma.IssueWhereInput[]): Prisma.IssueWhereInput => {
      const parts = [baseRoleWhere, ...extra].filter((part) => Object.keys(part).length > 0);
      if (parts.length === 0) return {};
      if (parts.length === 1) return parts[0];
      return { AND: parts };
    };

    const [total, issues, countsPayload] = await Promise.all([
      this.prisma.issue.count({ where }),
      this.prisma.issue.findMany({
        where,
        orderBy,
        take: limit,
        skip,
        include: {
          author: { select: { name: true, ...(includeEmails ? { email: true } : {}) } },
          assignedDepartment: true,
          assignedStaff: {
            select: {
              id: true,
              name: true,
              ...(includeEmails ? { email: true } : {}),
              availability: true,
              specialty: true,
            },
          },
          helpers: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  ...(includeEmails ? { email: true } : {}),
                  availability: true,
                  specialty: true,
                },
              },
            },
          },
          images: true,
          _count: { select: { upvotes: true } },
          upvotes: {
            where: { userId: user.id },
            select: { id: true },
          },
        },
      }),
      includeCounts
        ? Promise.all([
            this.prisma.issue.count({
              where: combineWhere({ status: { notIn: ['RESOLVED', 'REJECTED'] } }),
            }),
            this.prisma.issue.count({
              where: combineWhere({
                status: { notIn: ['RESOLVED', 'REJECTED'] },
                assignedDepartmentId: null,
              }),
            }),
            this.prisma.issue.count({
              where: combineWhere(buildSlaBreachedWhere(slaTargets)),
            }),
            this.prisma.issue.count({
              where: combineWhere({
                status: { notIn: ['RESOLVED', 'REJECTED'] },
                priority: 'CRITICAL',
              }),
            }),
            this.prisma.issue.count({
              where: combineWhere({ status: { in: ['RESOLVED', 'REJECTED'] } }),
            }),
            this.prisma.issue.count({ where: baseRoleWhere }),
          ]).then(([active, unassigned, breached, critical, resolved, all]) => ({
            active,
            unassigned,
            breached,
            critical,
            resolved,
            all,
          }))
        : Promise.resolve(undefined),
    ]);

    const data = issues.map(({ upvotes, ...issue }) =>
      sanitizeIssueParticipants(
        {
          ...omitActiveBlockerFields(issue),
          hasUpvoted: upvotes.length > 0,
          blocker: parseBlockerFromIssue(issue),
        },
        includeEmails,
      ),
    );

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: total > 0 ? Math.ceil(total / limit) : 0,
      },
      ...(countsPayload ? { counts: countsPayload } : {}),
    };
  }

  private validateAndUploadIssueImages(files: UploadedFileLike[]): Promise<CloudinaryUploadResult[]> {
    const nonEmpty = files.filter((file) => file && file.size > 0);
    if (nonEmpty.length > MAX_ISSUE_IMAGES) {
      throw new UploadValidationError(
        `You can upload at most ${MAX_ISSUE_IMAGES} images per issue.`,
      );
    }

    const buffers = nonEmpty.map((file, index) =>
      validateMulterImageFile(file, { fieldName: `Image ${index + 1}` }),
    );

    return Promise.all(
      buffers.map((buffer) => this.cloudinary.uploadImageBuffer(buffer, 'smart-campus/issues')),
    );
  }

  async createIssue(
    payload: unknown,
    user: AuthenticatedUser,
    imageFiles: UploadedFileLike[] = [],
  ) {
    if (user.role !== 'STUDENT') {
      throw new ForbiddenException('Only students can report new issues.');
    }

    const sysConfig = await this.systemConfigService.getConfig();
    if (sysConfig.maintenanceMode) {
      throw new ServiceUnavailableException(
        sysConfig.maintenanceMessage ||
          'Issue reporting is temporarily paused for scheduled system maintenance.',
      );
    }

    const validated = CreateIssueSchema.parse(payload);
    const resolvedDeptId = await this.routingService.resolveDepartmentForCategory(
      validated.category,
    );
    const assignedDepartmentId = resolvedDeptId ?? undefined;
    const initialStatus = assignedDepartmentId ? 'ASSIGNED' : 'REPORTED';

    let uploadResults: CloudinaryUploadResult[] = [];
    if (imageFiles.length > 0) {
      try {
        uploadResults = await this.validateAndUploadIssueImages(imageFiles);
      } catch (err) {
        if (err instanceof UploadValidationError) throw err;
        const resolved = this.cloudinary.resolveImageUploadError(err, 'Failed to upload issue images');
        throw new HttpException(resolved.message, resolved.status);
      }
    }

    let issueWithImages;
    try {
      issueWithImages = await this.prisma.issue.create({
        data: {
          title: validated.title,
          description: validated.description,
          category: validated.category,
          location: validated.location,
          latitude: validated.latitude,
          longitude: validated.longitude,
          priority: (validated.priority || 'MEDIUM') as Priority,
          authorId: user.id,
          affectedStudentsCount: 0,
          supportVotesCount: 0,
          impactLevel: 'LOW',
          status: initialStatus as IssueStatus,
          assignedDepartmentId,
          ...(uploadResults.length > 0
            ? {
                images: {
                  create: uploadResults.map((result) => ({
                    secure_url: result.url,
                    public_id: result.publicId,
                  })),
                },
              }
            : {}),
        },
        include: issueInclude,
      });
    } catch (dbErr) {
      if (uploadResults.length > 0) {
        await this.cloudinary.deleteImagesBulk(uploadResults.map((r) => r.publicId));
      }
      throw dbErr;
    }

    await this.notifications.notifyAdmins(
      `A new issue "${issueWithImages.title}" has been reported.`,
      issueWithImages.id,
    );

    if (assignedDepartmentId) {
      await this.notifications.notifyDepartmentManagers(
        assignedDepartmentId,
        `A new issue "${issueWithImages.title}" has been routed to your department.`,
        issueWithImages.id,
      );
    }

    await this.notifications
      .notifyBuildingWatchers?.(
        issueWithImages.location,
        `New issue reported in a building you watch: "${issueWithImages.title}" (${issueWithImages.location}).`,
        issueWithImages.id,
        user.id,
      )
      .catch(() => undefined);

    return issueWithImages;
  }

  async getIssueById(id: string, user: AuthenticatedUser) {
    const includeEmails = canViewParticipantEmails(user);

    const issue = await this.prisma.issue.findUnique({
      where: { id },
      include: {
        author: { select: { name: true, ...(includeEmails ? { email: true } : {}) } },
        assignedDepartment: true,
        assignedStaff: {
          select: {
            id: true,
            name: true,
            ...(includeEmails ? { email: true } : {}),
            availability: true,
            specialty: true,
          },
        },
        helpers: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                ...(includeEmails ? { email: true } : {}),
                availability: true,
                specialty: true,
              },
            },
          },
        },
        _count: { select: { upvotes: true } },
        upvotes: {
          where: { userId: user.id },
          select: { id: true },
        },
        images: true,
        impacts: { where: { studentId: user.id }, select: { id: true } },
        comments: {
          where: user.role !== 'STAFF' && user.role !== 'ADMIN' ? { isInternal: false } : undefined,
          include: {
            author: {
              select: {
                id: true,
                name: true,
                ...(includeEmails ? { email: true } : {}),
                role: true,
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!issue) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }

    if (!canViewIssue(user, issue)) {
      throw new ForbiddenException('You do not have access to this issue.');
    }

    const canViewInternal = canViewInternalIssueData(user, issue);
    const comments = canViewInternal
      ? issue.comments
      : issue.comments?.filter((comment) => !comment.isInternal);

    const isAffected = (issue.impacts?.length ?? 0) > 0;

    const blocker = parseBlockerFromIssue(issue);
    const [auditLogs, slaPolicy] = await Promise.all([
      this.prisma.auditLog
        .findMany({
          where: { targetType: 'Issue', targetId: issue.id },
          orderBy: { createdAt: 'asc' },
          take: 50,
          select: {
            id: true,
            action: true,
            createdAt: true,
            metadata: true,
            actor: { select: { id: true, name: true, role: true } },
          },
        })
        .catch(() => []),
      this.prisma.slaPolicy.findUnique({ where: { id: 'default' } }).catch(() => null),
    ]);

    const slaTargets = slaPolicyToTargetMap(slaPolicy);
    const workLogs = formatIssueAuditLogsToWorkLogs(
      auditLogs as unknown as IssueAuditLogRecord[],
      { includeInternal: canViewInternal },
    );

    return sanitizeIssueParticipants(
      {
        id: issue.id,
        title: issue.title,
        description: issue.description,
        category: issue.category,
        status: issue.status,
        priority: issue.priority,
        location: issue.location,
        latitude: issue.latitude,
        longitude: issue.longitude,
        authorId: issue.authorId,
        assignedDepartmentId: issue.assignedDepartmentId,
        assignedStaffId: issue.assignedStaffId,
        createdAt: issue.createdAt,
        updatedAt: issue.updatedAt,
        affectedStudentsCount: issue.affectedStudentsCount,
        impactLevel: issue.impactLevel,
        supportVotesCount: issue.supportVotesCount,
        afterImageUrl: issue.afterImageUrl,
        autoClosedAt: issue.autoClosedAt,
        rating: issue.rating,
        resolutionFeedback: issue.resolutionFeedback,
        author: issue.author,
        assignedDepartment: issue.assignedDepartment,
        assignedStaff: issue.assignedStaff,
        helpers: issue.helpers,
        _count: issue._count,
        hasUpvoted: Array.isArray(issue.upvotes) && issue.upvotes.length > 0,
        images: issue.images,
        comments,
        isAffected,
        blocker,
        workLogs,
        slaTargets,
      },
      includeEmails,
    );
  }

  async updateIssue(
    id: string,
    rawBody: Record<string, unknown>,
    newFiles: UploadedFileLike[],
    user: AuthenticatedUser,
    req: Request,
  ) {
    if (user.role !== 'ADMIN' && user.role !== 'STAFF' && user.role !== 'STUDENT') {
      throw new ForbiddenException('Forbidden');
    }

    const rawData: Record<string, unknown> = { ...rawBody };
    if (typeof rawData.helperStaffIds === 'string') {
      const trimmed = rawData.helperStaffIds.trim();
      if (trimmed.length > 0) {
        try {
          rawData.helperStaffIds = JSON.parse(trimmed);
        } catch {
          throw new BadRequestException('Invalid helperStaffIds format');
        }
      } else {
        rawData.helperStaffIds = [];
      }
    }

    let updateData: Record<string, unknown>;
    if (user.role === 'STUDENT') {
      const hasDisallowedKey = Object.entries(rawData).some(
        ([key, val]) => val !== undefined && !STUDENT_EDITABLE_FIELDS.has(key),
      );
      if (hasDisallowedKey) {
        throw new ForbiddenException(
          'Students can only edit report title, description, category, location, priority, or photos.',
        );
      }

      updateData = StudentUpdateIssueSchema.parse(rawData);
      const hasEditableValue = Object.values(updateData).some((v) => v !== undefined);
      if (!hasEditableValue && newFiles.length === 0) {
        throw new BadRequestException('Provide at least one field or photo to update.');
      }
    } else {
      updateData = UpdateIssueSchema.parse(rawData);
    }

    const existingIssue = await this.prisma.issue.findUnique({
      where: { id },
      include: { images: true, helpers: { select: { userId: true } } },
    });
    if (!existingIssue) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }

    this.authorizeUpdate(user, existingIssue, updateData);

    const sanitizedData: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(updateData)) {
      if (value !== undefined) sanitizedData[key] = value;
    }

    await this.validateAssignments(user, existingIssue, sanitizedData);

    const updateInclude = buildUpdateIssueInclude(user.id);

    if (this.isIdenticalUpdate(existingIssue, sanitizedData, newFiles)) {
      const current = await this.prisma.issue.findUnique({
        where: { id },
        include: updateInclude,
      });
      if (!current) return current;
      const { upvotes, ...rest } = current;
      return {
        ...rest,
        hasUpvoted: Array.isArray(upvotes) && upvotes.length > 0,
      };
    }

    let uploadedImages: CloudinaryUploadResult[] = [];
    if (newFiles.length > 0) {
      try {
        uploadedImages = await this.validateAndUploadIssueImages(newFiles);
      } catch (err) {
        if (err instanceof UploadValidationError) throw err;
        const resolved = this.cloudinary.resolveImageUploadError(err, 'Failed to upload issue images');
        throw new HttpException(resolved.message, resolved.status);
      }
    }

    const oldImageRecords = existingIssue.images || [];
    const { helperStaffIds, ...issueFields } = sanitizedData as {
      helperStaffIds?: string[];
      [key: string]: unknown;
    };

    let updatedIssue;
    try {
      updatedIssue = await this.prisma.$transaction(async (tx) => {
        if (uploadedImages.length > 0) {
          await tx.issueImage.deleteMany({ where: { issueId: id } });
          await tx.issueImage.createMany({
            data: uploadedImages.map((img) => ({
              secure_url: img.url,
              public_id: img.publicId,
              issueId: id,
            })),
          });
        }

        if (Array.isArray(helperStaffIds)) {
          await tx.issueHelper.deleteMany({ where: { issueId: id } });
          if (helperStaffIds.length > 0) {
            await tx.issueHelper.createMany({
              data: helperStaffIds.map((userId) => ({ issueId: id, userId })),
              skipDuplicates: true,
            });
          }
        } else if (
          'assignedDepartmentId' in issueFields &&
          issueFields.assignedDepartmentId !== existingIssue.assignedDepartmentId
        ) {
          await tx.issueHelper.deleteMany({ where: { issueId: id } });
        } else if (typeof issueFields.assignedStaffId === 'string') {
          await tx.issueHelper.deleteMany({
            where: { issueId: id, userId: issueFields.assignedStaffId },
          });
        }

        const updateDataWithClock: Record<string, unknown> = { ...issueFields };
        if (
          typeof issueFields.status === 'string' &&
          issueFields.status !== existingIssue.status
        ) {
          updateDataWithClock.verificationStartedAt =
            issueFields.status === 'VERIFICATION' ? new Date() : null;
          updateDataWithClock.verificationRemindedAt = null;
          if (!isBlockerEligibleStatus(issueFields.status)) {
            Object.assign(updateDataWithClock, CLEARED_BLOCKER_DATA);
          }
        }

        const issue = await tx.issue.update({
          where: { id },
          data: updateDataWithClock as Prisma.IssueUpdateInput,
          include: updateInclude,
        });

        const action =
          user.role === 'ADMIN'
            ? 'admin.issue.update'
            : user.role === 'STAFF'
              ? 'staff.issue.update'
              : 'student.issue.update';

        await tx.auditLog.create({
          data: {
            actorId: user.id,
            action,
            targetType: 'Issue',
            targetId: id,
            metadata: JSON.parse(
              JSON.stringify({
                title: issue.title,
                changedFields: Object.keys(sanitizedData),
                before: {
                  title: existingIssue.title,
                  category: existingIssue.category,
                  location: existingIssue.location,
                  status: existingIssue.status,
                  priority: existingIssue.priority,
                  assignedDepartmentId: existingIssue.assignedDepartmentId,
                  assignedStaffId: existingIssue.assignedStaffId,
                  helperStaffIds: (existingIssue.helpers ?? []).map((h) => h.userId),
                },
                after: {
                  title: issue.title,
                  category: issue.category,
                  location: issue.location,
                  status: issue.status,
                  priority: issue.priority,
                  assignedDepartmentId: issue.assignedDepartmentId,
                  assignedStaffId: issue.assignedStaffId,
                  helperStaffIds: (issue.helpers ?? []).map((h) => h.userId),
                },
              }),
            ),
            ipAddress: getClientIp(req),
            userAgent: getUserAgent(req),
          },
        });

        return issue;
      });
    } catch (err) {
      if (uploadedImages.length > 0) {
        await this.cloudinary.deleteImagesBulk(uploadedImages.map((img) => img.publicId));
      }
      throw err;
    }

    if (uploadedImages.length > 0 && oldImageRecords.length > 0) {
      await this.cloudinary.deleteImagesBulk(oldImageRecords.map((img) => img.public_id));
    }

    if (typeof sanitizedData.status === 'string' && sanitizedData.status !== existingIssue.status) {
      await this.workBlockerService?.clearBlockerOnTerminalTransition?.(
        id,
        sanitizedData.status,
        updatedIssue.title,
        user,
        req,
        Boolean(existingIssue.activeBlockerReason),
      );
    }

    await this.dispatchUpdateNotifications(existingIssue, updatedIssue, sanitizedData, id);
    const { upvotes, ...restUpdatedIssue } = updatedIssue;
    return {
      ...omitActiveBlockerFields(restUpdatedIssue),
      hasUpvoted: Array.isArray(upvotes) && upvotes.length > 0,
    };
  }

  private assertValidStatusTransition(
    user: AuthenticatedUser,
    issue: { status: IssueStatus | string; afterImageUrl?: string | null },
    nextStatus: IssueStatus | string,
  ) {
    if (nextStatus === issue.status) return;

    if (user.role === 'STAFF') {
      if (issue.status === 'RESOLVED' || issue.status === 'REJECTED') {
        throw new BadRequestException('Resolved or rejected tickets cannot be reopened by staff.');
      }
      if (nextStatus === 'RESOLVED') {
        throw new ForbiddenException(
          'Department staff must mark completed work as VERIFICATION so the reporter can verify resolution.',
        );
      }
    }

    if (
      nextStatus === 'REJECTED' &&
      (issue.status === 'RESOLVED' || issue.status === 'VERIFICATION')
    ) {
      throw new BadRequestException('Resolved or verification-stage tickets cannot be rejected.');
    }

    if (nextStatus === 'VERIFICATION' && !issue.afterImageUrl) {
      throw new BadRequestException(
        'An after photo is required before marking issue for verification.',
      );
    }
  }

  private authorizeUpdate(
    user: AuthenticatedUser,
    existingIssue: ExistingIssueWithRelations,
    updateData: Record<string, unknown>,
  ) {
    if (user.role === 'STUDENT') {
      if (existingIssue.authorId !== user.id) {
        throw new ForbiddenException('You can only edit issues you reported.');
      }
      if (existingIssue.status !== 'REPORTED') {
        throw new ConflictException(
          'Issues can only be edited while in REPORTED status before triage or assignment.',
        );
      }
      const forbiddenKeys = [
        'status',
        'assignedDepartmentId',
        'assignedStaffId',
        'helperStaffIds',
        'internalNotes',
      ];
      if (forbiddenKeys.some((key) => updateData[key] !== undefined)) {
        throw new ForbiddenException(
          'Students can only edit report title, description, category, location, priority, or photos.',
        );
      }
      return;
    }

    if (!canUpdateIssue(user, existingIssue)) {
      throw new ForbiddenException(getIssueUpdateForbiddenMessage(user));
    }

    if (user.role === 'STAFF') {
      if (
        'title' in updateData ||
        'description' in updateData ||
        'category' in updateData ||
        'location' in updateData
      ) {
        throw new ForbiddenException(
          'Only admins or the original reporter before triage can edit report details.',
        );
      }
      if (
        'assignedDepartmentId' in updateData &&
        updateData.assignedDepartmentId !== existingIssue.assignedDepartmentId
      ) {
        throw new ForbiddenException('Only admins can route issues between departments.');
      }
      if (('assignedStaffId' in updateData || 'helperStaffIds' in updateData) && !user.isManager) {
        throw new ForbiddenException('Only department managers can assign technicians.');
      }
      if (
        'priority' in updateData &&
        updateData.priority !== existingIssue.priority &&
        !user.isManager
      ) {
        throw new ForbiddenException('Only admins and department managers can change issue priority.');
      }
    }

    if ('status' in updateData && typeof updateData.status === 'string') {
      this.assertValidStatusTransition(user, existingIssue, updateData.status);
    }
  }

  private async validateAssignments(
    user: AuthenticatedUser,
    existingIssue: ExistingIssueWithRelations,
    sanitized: Record<string, unknown>,
  ) {
    if (user.role === 'STAFF') {
      const nextStaffId =
        'assignedStaffId' in sanitized
          ? sanitized.assignedStaffId || null
          : existingIssue.assignedStaffId;

      if ('assignedStaffId' in sanitized) {
        sanitized.assignedStaffId = nextStaffId;
        if (nextStaffId) {
          if (!user.departmentId) {
            throw new ForbiddenException(
              'Your manager account must be assigned to a department to assign technicians.',
            );
          }
          const staff = await this.prisma.user.findFirst({
            where: {
              id: nextStaffId as string,
              role: 'STAFF',
              isActive: true,
              departmentId: user.departmentId,
            },
            select: { id: true },
          });
          if (!staff) {
            throw new ForbiddenException('Assigned technician must belong to your department.');
          }
        }
      }

      if ('helperStaffIds' in sanitized && Array.isArray(sanitized.helperStaffIds)) {
        const helperIds = Array.from(new Set(sanitized.helperStaffIds as string[])).filter(
          (uid) => uid !== nextStaffId,
        );
        if (helperIds.length > 0) {
          if (!user.departmentId) {
            throw new ForbiddenException(
              'Your manager account must be assigned to a department to assign assisting crew.',
            );
          }
          const helpers = await this.prisma.user.findMany({
            where: {
              id: { in: helperIds },
              role: 'STAFF',
              isActive: true,
              departmentId: user.departmentId,
            },
            select: { id: true },
          });
          if (helpers.length !== helperIds.length) {
            throw new ForbiddenException(
              'All assisting crew members must belong to your department.',
            );
          }
        }
        sanitized.helperStaffIds = helperIds;
      }
    } else if (user.role === 'ADMIN') {
      const nextDepartmentId =
        'assignedDepartmentId' in sanitized
          ? sanitized.assignedDepartmentId || null
          : existingIssue.assignedDepartmentId;
      const departmentChanged =
        'assignedDepartmentId' in sanitized &&
        nextDepartmentId !== existingIssue.assignedDepartmentId;
      const nextStaffId =
        'assignedStaffId' in sanitized
          ? sanitized.assignedStaffId || null
          : departmentChanged
            ? null
            : existingIssue.assignedStaffId;

      if ('assignedDepartmentId' in sanitized) {
        sanitized.assignedDepartmentId = nextDepartmentId;
      }
      if ('assignedStaffId' in sanitized || (departmentChanged && existingIssue.assignedStaffId)) {
        sanitized.assignedStaffId = nextStaffId;
      }

      if (nextStaffId && !nextDepartmentId) {
        throw new BadRequestException('Assign a department before assigning staff.');
      }

      if (nextDepartmentId && nextStaffId) {
        const [department, staff] = await Promise.all([
          this.prisma.department.findFirst({
            where: { id: nextDepartmentId as string, isOperational: true },
            select: { id: true },
          }),
          this.prisma.user.findFirst({
            where: {
              id: nextStaffId as string,
              role: 'STAFF',
              departmentId: nextDepartmentId as string,
            },
            select: { id: true },
          }),
        ]);
        if (!department) {
          throw new BadRequestException('Assigned department must exist and be operational.');
        }
        if (!staff) {
          throw new BadRequestException('Assigned staff must belong to the assigned department.');
        }
      } else if (nextDepartmentId) {
        const department = await this.prisma.department.findFirst({
          where: { id: nextDepartmentId as string, isOperational: true },
          select: { id: true },
        });
        if (!department) {
          throw new BadRequestException('Assigned department must exist and be operational.');
        }
      }

      if ('helperStaffIds' in sanitized && Array.isArray(sanitized.helperStaffIds)) {
        const helperIds = Array.from(new Set(sanitized.helperStaffIds as string[])).filter(
          (uid) => uid !== nextStaffId,
        );
        if (helperIds.length > 0 && !nextDepartmentId) {
          throw new BadRequestException('Assign a department before assigning assisting crew.');
        }
        if (helperIds.length > 0 && nextDepartmentId) {
          const helpers = await this.prisma.user.findMany({
            where: {
              id: { in: helperIds },
              role: 'STAFF',
              departmentId: nextDepartmentId as string,
            },
            select: { id: true },
          });
          if (helpers.length !== helperIds.length) {
            throw new BadRequestException(
              'All assisting crew members must belong to the assigned department.',
            );
          }
        }
        sanitized.helperStaffIds = helperIds;
      }
    }
  }

  private isIdenticalUpdate(
    existingIssue: ExistingIssueWithRelations,
    sanitizedData: Record<string, unknown>,
    newFiles: UploadedFileLike[],
  ): boolean {
    if (newFiles.length > 0) return false;
    if (Object.keys(sanitizedData).length === 0) return true;

    for (const [key, value] of Object.entries(sanitizedData)) {
      if (key === 'helperStaffIds') {
        const nextHelpers = Array.isArray(value) ? [...value].sort() : [];
        const existingHelpers = Array.isArray(existingIssue.helpers)
          ? existingIssue.helpers.map((h) => h.userId).sort()
          : [];
        if (
          nextHelpers.length !== existingHelpers.length ||
          nextHelpers.some((helperId, idx) => helperId !== existingHelpers[idx])
        ) {
          return false;
        }
        continue;
      }
      const existingValue = existingIssue[key as keyof typeof existingIssue];
      if ((value ?? null) !== (existingValue ?? null)) {
        return false;
      }
    }

    return true;
  }

  private async dispatchUpdateNotifications(
    existingIssue: ExistingIssueWithRelations,
    updatedIssue: Prisma.IssueGetPayload<{ include: ReturnType<typeof buildUpdateIssueInclude> }>,
    sanitizedData: Record<string, unknown>,
    issueId: string,
  ) {
    try {
      if (sanitizedData.status && updatedIssue.authorId) {
        let message = '';
        if (sanitizedData.status === 'ASSIGNED') message = 'Your report has been assigned.';
        else if (sanitizedData.status === 'IN_PROGRESS') message = 'Your report is now in progress.';
        else if (sanitizedData.status === 'RESOLVED') message = 'Your report has been resolved.';
        else if (sanitizedData.status === 'VERIFICATION') {
          message = 'Your report has been marked as fixed. Please verify.';
        } else if (sanitizedData.status === 'REJECTED') message = 'Your report has been rejected.';

        if (message) {
          await this.notifications.createNotification(
            updatedIssue.authorId,
            message,
            issueId,
            sanitizedData.status === 'VERIFICATION' ? 'VERIFICATION' : 'ISSUE_STATUS',
          );
        }
      }

      if (
        sanitizedData.assignedStaffId &&
        sanitizedData.assignedStaffId !== existingIssue.assignedStaffId
      ) {
        await this.notifications.createNotification(
          sanitizedData.assignedStaffId as string,
          `You have been assigned as Lead Technician on "${updatedIssue.title}"`,
          issueId,
        );
      }

      if (Array.isArray(sanitizedData.helperStaffIds)) {
        const previousHelperIds = new Set(existingIssue.helpers.map((h) => h.userId));
        const addedHelperIds = (sanitizedData.helperStaffIds as string[]).filter(
          (uid) => !previousHelperIds.has(uid),
        );
        await Promise.all(
          addedHelperIds.map((uid) =>
            this.notifications.createNotification(
              uid,
              `You have been added as assisting crew on "${updatedIssue.title}"`,
              issueId,
            ),
          ),
        );
      }

      if (sanitizedData.assignedDepartmentId) {
        await this.notifications.notifyDepartmentManagers(
          sanitizedData.assignedDepartmentId as string,
          `The issue "${updatedIssue.title}" has been manually routed to your department.`,
          issueId,
        );
      }
    } catch (err) {
      console.error('Notification dispatch failed after issue update:', err);
    }
  }

  async deleteIssue(id: string, user: AuthenticatedUser, body: unknown, req: Request) {
    if (user.role !== 'ADMIN' && user.role !== 'STUDENT') {
      throw new ForbiddenException('Forbidden');
    }

    const issue = await this.prisma.issue.findUnique({
      where: { id },
      include: { images: true },
    });

    if (!issue) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }

    let withdrawReason: string | undefined;
    if (user.role === 'STUDENT') {
      if (issue.authorId !== user.id) {
        throw new ForbiddenException('You can only withdraw issues you reported.');
      }
      if (issue.status !== 'REPORTED') {
        throw new ConflictException(
          'Only REPORTED issues can be withdrawn before triage or assignment.',
        );
      }
      const parsed = WithdrawIssueSchema.safeParse(body);
      if (parsed.success && parsed.data.reason) {
        withdrawReason = parsed.data.reason;
      }
    }

    const publicIdsToDelete = (issue.images ?? []).map((img) => img.public_id);
    if (issue.afterImagePublicId) {
      publicIdsToDelete.push(issue.afterImagePublicId);
    }
    if (publicIdsToDelete.length > 0) {
      await this.cloudinary.deleteImagesBulk(publicIdsToDelete);
    }

    await this.prisma.issue.delete({ where: { id } });
    await this.prisma.notification.deleteMany({ where: { issueId: id } }).catch(() => undefined);

    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: user.role === 'STUDENT' ? 'student.issue.withdraw' : 'admin.issue.delete',
      targetType: 'Issue',
      targetId: id,
      metadata: {
        title: issue.title,
        category: issue.category,
        location: issue.location,
        status: issue.status,
        assignedDepartmentId: issue.assignedDepartmentId,
        assignedStaffId: issue.assignedStaffId,
        ...(withdrawReason ? { reason: withdrawReason } : {}),
      },
    });

    return {
      message:
        user.role === 'STUDENT'
          ? 'Issue withdrawn successfully'
          : 'Issue deleted successfully',
    };
  }

  async markAffected(
    issueId: string,
    user: AuthenticatedUser,
    body?: { building?: string; floor?: string },
  ) {
    if (user.role !== 'STUDENT') {
      throw new ForbiddenException('Forbidden: Student only action');
    }
    const issue = await this.prisma.issue.findUnique({ where: { id: issueId } });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${issueId} not found`);
    }
    const result = await this.impactService.ensureStudentIssueImpact(issueId, user.id, {
      building: body?.building,
      floor: body?.floor,
    });
    if (result.affectedStatus === 'already_affected') {
      throw new BadRequestException('You have already marked yourself as affected by this issue.');
    }
    return {
      affectedStudentsCount: result.affectedStudentsCount,
      supportVotesCount: result.supportVotesCount,
      impactLevel: result.impactLevel,
      isAffected: result.isAffected,
    };
  }

  async unmarkAffected(issueId: string, user: AuthenticatedUser) {
    if (user.role !== 'STUDENT') {
      throw new ForbiddenException('Forbidden: Student only action');
    }
    const existing = await this.prisma.issueImpact.findUnique({
      where: { studentId_issueId: { studentId: user.id, issueId } },
    });
    if (!existing) {
      throw new BadRequestException('You have not marked yourself as affected by this issue.');
    }
    await this.prisma.issueImpact.delete({ where: { id: existing.id } });
    return this.impactService.recalculateIssueImpact(issueId, user.id);
  }

  async getAffectedBreakdown(id: string, user: AuthenticatedUser) {
    const issue = await this.prisma.issue.findUnique({ where: { id } });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }
    if (!canViewIssue(user, issue)) {
      throw new ForbiddenException('You do not have access to this issue.');
    }
    const impacts = await this.prisma.issueImpact.findMany({
      where: { issueId: id },
      select: { building: true, floor: true },
    });
    return buildAffectedBreakdown(impacts);
  }

  async uploadAfterPhoto(id: string, user: AuthenticatedUser, file: UploadedFileLike | undefined) {
    if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
      throw new ForbiddenException('Forbidden');
    }

    const issue = await this.prisma.issue.findUnique({
      where: { id },
      include: { helpers: { select: { userId: true } } },
    });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }
    if (!canExecuteIssueWork(user, issue)) {
      throw new ForbiddenException(getIssueExecuteForbiddenMessage(user));
    }

    try {
      const buffer = validateMulterImageFile(file, { fieldName: 'Completion photo' });
      const result = await this.cloudinary.uploadImageBuffer(buffer, 'smart-campus/issues');
      const previousPublicId = issue.afterImagePublicId;

      const updated = await this.prisma.issue.update({
        where: { id },
        data: {
          afterImageUrl: result.url,
          afterImagePublicId: result.publicId,
        },
      });

      if (previousPublicId && previousPublicId !== result.publicId) {
        await this.cloudinary.deleteImage(previousPublicId);
      }

      return updated;
    } catch (err) {
      if (err instanceof UploadValidationError) throw err;
      const resolved = this.cloudinary.resolveImageUploadError(err, 'Failed to upload after photo');
      throw new HttpException(resolved.message, resolved.status);
    }
  }

  async claimIssue(id: string, user: AuthenticatedUser) {
    if (user.role !== 'STAFF' || user.isManager) {
      throw new ForbiddenException(
        'Only department technicians can claim tickets from the open pool.',
      );
    }

    const existing = await this.prisma.issue.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        authorId: true,
        assignedDepartmentId: true,
        assignedStaffId: true,
        status: true,
        priority: true,
      },
    });

    if (!existing) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }
    if (existing.assignedStaffId) {
      throw new ConflictException('This ticket has already been assigned or claimed.');
    }
    if (!canClaimIssue(user, existing)) {
      throw new ForbiddenException(
        'Only unassigned Low or Medium priority tickets in your department can be self-claimed.',
      );
    }

    const claimed = await this.prisma.issue.updateMany({
      where: {
        id,
        assignedStaffId: null,
        assignedDepartmentId: user.departmentId,
        status: { in: [...CLAIMABLE_POOL_STATUSES] },
      },
      data: {
        assignedStaffId: user.id,
        status: 'ASSIGNED',
      },
    });

    if (claimed.count === 0) {
      throw new ConflictException('This ticket has already been claimed by another technician.');
    }

    await this.prisma.issueHelper.deleteMany({ where: { issueId: id, userId: user.id } });

    const updatedIssue = await this.prisma.issue.findUnique({
      where: { id },
      include: issueInclude,
    });

    if (existing.authorId) {
      await this.notifications
        .createNotification(
          existing.authorId,
          `Your report "${existing.title}" has been picked up by ${user.name}.`,
          id,
        )
        .catch((err) => console.warn('Claim notification skipped:', err));
    }

    return updatedIssue;
  }

  async listComments(issueId: string, user: AuthenticatedUser) {
    const issue = await this.prisma.issue.findUnique({
      where: { id: issueId },
      include: { helpers: { select: { userId: true } } },
    });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${issueId} not found`);
    }
    if (!canViewIssue(user, issue)) {
      throw new ForbiddenException('You do not have access to this issue.');
    }

    const canViewInternal = canViewInternalIssueData(user, issue);
    const includeEmails = canViewParticipantEmails(user);

    const comments = await this.prisma.comment.findMany({
      where: {
        issueId,
        ...(!canViewInternal ? { isInternal: false } : {}),
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            ...(includeEmails ? { email: true } : {}),
            role: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return includeEmails
      ? comments
      : comments.map((c) => ({ ...c, author: omitEmail(c.author, false) }));
  }

  private assertValidCommentAttachmentUrl(imageUrl: string, user: AuthenticatedUser) {
    const publicId = this.cloudinary.extractCommentImagePublicId(imageUrl);
    if (!publicId) {
      throw new BadRequestException('Comment attachment must be a valid uploaded comment image URL.');
    }
    if (!this.cloudinary.isCommentImageOwnedByUser(publicId, user.id)) {
      throw new ForbiddenException('You can only attach comment images that you uploaded.');
    }
  }

  async createComment(issueId: string, user: AuthenticatedUser, body: unknown) {
    if (!hasPermission(user.role, 'comments:create')) {
      throw new ForbiddenException('You do not have permission to post comments.');
    }

    const issue = await this.prisma.issue.findUnique({
      where: { id: issueId },
      include: {
        author: { select: { id: true, name: true, email: true, role: true } },
        assignedStaff: { select: { id: true, name: true, email: true, role: true } },
        helpers: {
          select: {
            userId: true,
            user: { select: { id: true, name: true, email: true, role: true } },
          },
        },
      },
    });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${issueId} not found`);
    }
    if (!canViewIssue(user, issue)) {
      throw new ForbiddenException('You do not have access to this issue.');
    }

    const validated = CreateCommentSchema.parse(body);
    const isInternal =
      (user.role === 'STAFF' || user.role === 'ADMIN') && validated.isInternal === true;

    if (isInternal && !canViewInternalIssueData(user, issue)) {
      throw new ForbiddenException(getIssueExecuteForbiddenMessage(user));
    }

    const normalizedImageUrl = validated.imageUrl?.trim() || null;
    if (normalizedImageUrl) {
      this.assertValidCommentAttachmentUrl(normalizedImageUrl, user);
    }

    const includeEmails = canViewParticipantEmails(user);
    const comment = await this.prisma.comment.create({
      data: {
        issueId,
        authorId: user.id,
        content: validated.content,
        isInternal,
        imageUrl: normalizedImageUrl ?? undefined,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            ...(includeEmails ? { email: true } : {}),
            role: true,
          },
        },
      },
    });

    await this.commentCollab
      .notifyIssueCommentStakeholders({
        issue,
        commentContent: validated.content,
        isInternal,
        actor: { id: user.id, name: user.name, role: user.role },
      })
      .catch((err) => {
        console.warn('Comment stakeholder notification dispatch failed:', err);
      });

    return includeEmails ? comment : { ...comment, author: omitEmail(comment.author, false) };
  }

  async updateComment(issueId: string, commentId: string, user: AuthenticatedUser, body: unknown) {
    const issue = await this.prisma.issue.findUnique({
      where: { id: issueId },
      include: { helpers: { select: { userId: true } } },
    });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${issueId} not found`);
    }
    if (!canViewIssue(user, issue)) {
      throw new ForbiddenException('You do not have access to this issue.');
    }

    const comment = await this.prisma.comment.findUnique({ where: { id: commentId } });
    if (!comment || comment.issueId !== issueId) {
      throw new NotFoundException(`Comment with ID ${commentId} not found`);
    }
    if (comment.authorId !== user.id) {
      throw new ForbiddenException('You can only edit your own comments');
    }
    if (comment.isInternal && user.role === 'STAFF' && !canViewInternalIssueData(user, issue)) {
      throw new ForbiddenException(getIssueExecuteForbiddenMessage(user));
    }

    const validated = UpdateCommentSchema.parse(body);
    const nextContent =
      validated.content !== undefined ? validated.content.trim() : comment.content;
    const nextImageUrl =
      validated.imageUrl !== undefined
        ? validated.imageUrl?.trim() || null
        : comment.imageUrl;

    if (nextImageUrl && nextImageUrl !== comment.imageUrl) {
      this.assertValidCommentAttachmentUrl(nextImageUrl, user);
    }

    if (!nextContent && !nextImageUrl) {
      throw new BadRequestException('A comment must have text or an image');
    }

    const includeEmails = canViewParticipantEmails(user);
    const updated = await this.prisma.comment.update({
      where: { id: commentId },
      data: {
        content: nextContent,
        imageUrl: nextImageUrl,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            ...(includeEmails ? { email: true } : {}),
            role: true,
          },
        },
      },
    });

    if (comment.imageUrl && nextImageUrl !== comment.imageUrl) {
      const publicId = this.cloudinary.extractCommentImagePublicId(comment.imageUrl);
      if (publicId) await this.cloudinary.deleteImage(publicId);
    }

    return includeEmails ? updated : { ...updated, author: omitEmail(updated.author, false) };
  }

  async deleteComment(issueId: string, commentId: string, user: AuthenticatedUser) {
    const issue = await this.prisma.issue.findUnique({
      where: { id: issueId },
      include: { helpers: { select: { userId: true } } },
    });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${issueId} not found`);
    }
    if (!canViewIssue(user, issue)) {
      throw new ForbiddenException('You do not have access to this issue.');
    }

    const comment = await this.prisma.comment.findUnique({ where: { id: commentId } });
    if (!comment || comment.issueId !== issueId) {
      throw new NotFoundException(`Comment with ID ${commentId} not found`);
    }

    if (user.role !== 'ADMIN' && comment.authorId !== user.id) {
      throw new ForbiddenException('You can only delete your own comments');
    }
    if (comment.isInternal && user.role === 'STAFF' && !canViewInternalIssueData(user, issue)) {
      throw new ForbiddenException(getIssueExecuteForbiddenMessage(user));
    }

    await this.prisma.comment.delete({ where: { id: commentId } });
    const publicId = this.cloudinary.extractCommentImagePublicId(comment.imageUrl);
    if (publicId) await this.cloudinary.deleteImage(publicId);

    return { message: 'Comment deleted successfully' };
  }

  async escalateIssue(id: string, user: AuthenticatedUser, body: unknown, req: Request) {
    if (user.role !== 'ADMIN' && (user.role !== 'STAFF' || !user.isManager)) {
      throw new ForbiddenException(
        'Only administrators and department managers can escalate issues.',
      );
    }

    const validated = EscalateIssueSchema.parse(body ?? {});
    const existing = await this.prisma.issue.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        assignedDepartmentId: true,
        assignedStaffId: true,
        escalationCount: true,
      },
    });

    if (!existing) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }
    if (
      user.role === 'STAFF' &&
      (!user.departmentId || existing.assignedDepartmentId !== user.departmentId)
    ) {
      throw new ForbiddenException('Managers can only escalate issues within their own department.');
    }
    if (existing.status === 'RESOLVED' || existing.status === 'REJECTED') {
      throw new BadRequestException('Cannot escalate a closed or resolved issue.');
    }

    const nextPriority = validated.bumpPriority
      ? getEscalatedPriority(existing.priority)
      : existing.priority;
    const now = new Date();

    const updated = await this.prisma.$transaction(async (tx) => {
      const issue = await tx.issue.update({
        where: { id },
        data: {
          priority: nextPriority,
          escalatedAt: now,
          escalationCount: { increment: 1 },
        },
        select: {
          id: true,
          title: true,
          status: true,
          priority: true,
          escalatedAt: true,
          escalationCount: true,
          assignedDepartmentId: true,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action:
            user.role === 'ADMIN' ? 'admin.issue.escalate' : 'staff.manager.issue.escalate',
          targetType: 'Issue',
          targetId: id,
          metadata: JSON.parse(
            JSON.stringify({
              title: existing.title,
              note:
                validated.note ??
                (user.role === 'ADMIN'
                  ? 'SLA breach escalation triggered by Admin'
                  : 'SLA breach escalation triggered by Department Manager'),
              before: {
                priority: existing.priority,
                escalationCount: existing.escalationCount,
              },
              after: {
                priority: issue.priority,
                escalationCount: issue.escalationCount,
              },
            }),
          ),
          ipAddress: getClientIp(req),
          userAgent: getUserAgent(req),
        },
      });

      return issue;
    });

    const escalationMsg = `SLA Escalation: "${existing.title}" requires immediate attention (Priority: ${updated.priority}).`;
    const tasks: Promise<unknown>[] = [];

    if (existing.assignedStaffId) {
      tasks.push(
        this.notifications
          .createNotification(existing.assignedStaffId, escalationMsg, id)
          .catch(() => undefined),
      );
    }

    if (user.role === 'ADMIN' && existing.assignedDepartmentId) {
      tasks.push(
        this.notifications
          .notifyDepartmentManagers(existing.assignedDepartmentId, escalationMsg, id)
          .catch(() => undefined),
      );
    } else {
      tasks.push(this.notifications.notifyAdmins(escalationMsg, id).catch(() => undefined));
    }

    await Promise.all(tasks);
    return updated;
  }

  async getImpact(id: string, user: AuthenticatedUser) {
    const issue = await this.prisma.issue.findUnique({
      where: { id },
      select: {
        authorId: true,
        assignedDepartmentId: true,
        assignedStaffId: true,
        affectedStudentsCount: true,
        supportVotesCount: true,
        impactLevel: true,
        impacts: { where: { studentId: user.id }, select: { id: true } },
      },
    });

    if (!issue) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }
    if (!canViewIssue(user, issue)) {
      throw new ForbiddenException('You do not have access to this issue.');
    }

    const { impacts, ...summary } = issue;
    return {
      ...summary,
      isAffected: (impacts?.length ?? 0) > 0,
    };
  }

  async getMentionCandidates(issueId: string, user: AuthenticatedUser) {
    const issue = await this.prisma.issue.findUnique({
      where: { id: issueId },
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        authorId: true,
        assignedDepartmentId: true,
        assignedStaffId: true,
        author: { select: { id: true, name: true, role: true } },
        assignedStaff: { select: { id: true, name: true, role: true } },
        helpers: {
          select: {
            userId: true,
            user: { select: { id: true, name: true, role: true } },
          },
        },
      },
    });

    if (!issue) {
      throw new NotFoundException(`Issue with ID ${issueId} not found`);
    }
    if (!canViewIssue(user, issue)) {
      throw new ForbiddenException('You do not have access to this issue.');
    }

    const canViewInternal = canViewInternalIssueData(user, issue);
    const candidates = await this.commentCollab.getIssueMentionCandidates(
      issue,
      user,
      canViewInternal,
    );
    return { candidates };
  }

  async updateStatus(id: string, user: AuthenticatedUser, body: unknown, req: Request) {
    if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
      throw new ForbiddenException('Forbidden');
    }

    const parsed = UpdateIssueStatusSchema.parse(body);
    const newStatus = parsed.status;
    const diagnosticSummary = parsed.diagnosticSummary ?? null;
    const rejectionReason = parsed.rejectionReason?.trim() || null;

    const issue = await this.prisma.issue.findUnique({
      where: { id },
      include: { helpers: { select: { userId: true } } },
    });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }
    if (!canExecuteIssueWork(user, issue)) {
      throw new ForbiddenException(getIssueExecuteForbiddenMessage(user));
    }

    if (newStatus === 'REJECTED' && !canUpdateIssue(user, issue)) {
      throw new ForbiddenException(getIssueUpdateForbiddenMessage(user));
    }

    this.assertValidStatusTransition(user, issue, newStatus);

    const updated = await this.prisma.issue.update({
      where: { id },
      data: {
        status: newStatus as IssueStatus,
        ...(newStatus !== issue.status
          ? {
              verificationStartedAt: newStatus === 'VERIFICATION' ? new Date() : null,
              verificationRemindedAt: null,
            }
          : {}),
        ...(!isBlockerEligibleStatus(newStatus) ? CLEARED_BLOCKER_DATA : {}),
      },
    });

    if (
      newStatus === 'VERIFICATION' &&
      diagnosticSummary &&
      hasDiagnosticContent(diagnosticSummary)
    ) {
      await this.prisma.comment.create({
        data: {
          issueId: id,
          authorId: user.id,
          isInternal: true,
          content: formatDiagnosticWorkLog(diagnosticSummary),
        },
      });
    } else if (newStatus === 'REJECTED' && rejectionReason) {
      await this.prisma.comment.create({
        data: {
          issueId: id,
          authorId: user.id,
          isInternal: false,
          content: `[Ticket Rejected] ${rejectionReason}`,
        },
      });
    }

    await this.workBlockerService.clearBlockerOnTerminalTransition(
      id,
      newStatus,
      issue.title,
      user,
      req,
      Boolean(issue.activeBlockerReason),
    );

    if (newStatus === 'VERIFICATION') {
      await this.notifications.createNotification(
        issue.authorId,
        'Your report has been marked as fixed. Please verify.',
        id,
        'VERIFICATION',
      );
    } else if (newStatus === 'IN_PROGRESS') {
      await this.notifications.createNotification(
        issue.authorId,
        'Your report is now in progress.',
        id,
      );
    } else if (newStatus === 'REJECTED') {
      const reasonSuffix = rejectionReason ? ` Reason: ${rejectionReason}` : '';
      await this.notifications.createNotification(
        issue.authorId,
        `Your report "${issue.title}" was closed as rejected.${reasonSuffix}`,
        id,
      );
    }

    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: user.role === 'ADMIN' ? 'admin.issue.update_status' : 'staff.issue.update_status',
      targetType: 'Issue',
      targetId: id,
      metadata: {
        title: issue.title,
        before: { status: issue.status },
        after: { status: updated.status },
        ...(diagnosticSummary && hasDiagnosticContent(diagnosticSummary)
          ? { diagnosticSummary }
          : {}),
        ...(newStatus === 'REJECTED' && rejectionReason ? { rejectionReason } : {}),
      },
    });

    return updated;
  }

  async upvoteIssue(
    issueId: string,
    user: AuthenticatedUser,
    options: { mode: 'toggle' | 'ensure'; markAffected: boolean; building?: string; floor?: string },
  ) {
    if (user.role !== 'STUDENT') {
      throw new ForbiddenException('Only students can support issues.');
    }

    const issue = await this.prisma.issue.findUnique({ where: { id: issueId } });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${issueId} not found`);
    }

    const existingUpvote = await this.prisma.upvote.findUnique({
      where: { userId_issueId: { userId: user.id, issueId } },
    });

    let upvoteStatus: 'added' | 'removed' | 'already_added';
    let message: string;

    if (existingUpvote && options.mode === 'toggle') {
      await this.prisma.$transaction([
        this.prisma.upvote.delete({ where: { id: existingUpvote.id } }),
        this.prisma.issue.update({
          where: { id: issueId },
          data: { supportVotesCount: { decrement: 1 } },
        }),
      ]);
      upvoteStatus = 'removed';
      message = 'Upvote removed';
    } else if (existingUpvote && options.mode === 'ensure') {
      upvoteStatus = 'already_added';
      message = 'Already supported';
    } else {
      await this.prisma.$transaction([
        this.prisma.upvote.create({ data: { userId: user.id, issueId } }),
        this.prisma.issue.update({
          where: { id: issueId },
          data: { supportVotesCount: { increment: 1 } },
        }),
      ]);
      upvoteStatus = 'added';
      message = 'Upvote added';
    }

    if (options.markAffected && upvoteStatus !== 'removed') {
      const affectedResult = await this.impactService.ensureStudentIssueImpact(
        issueId,
        user.id,
        { building: options.building, floor: options.floor },
      );
      return { message, status: upvoteStatus, ...affectedResult };
    }

    return { message, status: upvoteStatus };
  }

  async verifyIssue(id: string, user: AuthenticatedUser, body: unknown, req: Request) {
    if (user.role !== 'STUDENT') {
      throw new ForbiddenException('Forbidden: Student only action');
    }

    const issue = await this.prisma.issue.findUnique({
      where: { id },
      include: {
        author: true,
        helpers: { select: { userId: true } },
      },
    });

    if (!issue) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }
    if (issue.authorId !== user.id) {
      throw new ForbiddenException('Only the original reporter can verify resolution.');
    }
    if (issue.status !== 'VERIFICATION') {
      throw new BadRequestException('Issue is not in VERIFICATION state.');
    }

    const parsed = VerifyIssueSchema.parse(body);
    const { resolved, rating, feedback, reason } = parsed;

    const notifyStakeholders = async (message: string) => {
      const tasks: Promise<unknown>[] = [];
      const notifiedUserIds = new Set<string>([user.id]);

      if (issue.assignedStaffId && !notifiedUserIds.has(issue.assignedStaffId)) {
        notifiedUserIds.add(issue.assignedStaffId);
        tasks.push(this.notifications.createNotification(issue.assignedStaffId, message, id));
      }
      for (const helper of issue.helpers ?? []) {
        if (helper.userId && !notifiedUserIds.has(helper.userId)) {
          notifiedUserIds.add(helper.userId);
          tasks.push(this.notifications.createNotification(helper.userId, message, id));
        }
      }
      if (issue.assignedDepartmentId) {
        tasks.push(
          this.notifications.notifyDepartmentManagers(issue.assignedDepartmentId, message, id),
        );
      }
      if (!issue.assignedStaffId && !issue.assignedDepartmentId) {
        tasks.push(this.notifications.notifyAdmins(message, id));
      }
      if (tasks.length > 0) await Promise.allSettled(tasks);
    };

    if (resolved) {
      const normalizedRating = rating ?? undefined;
      const normalizedFeedback =
        feedback !== undefined && feedback !== null ? feedback : undefined;

      const updated = await this.prisma.issue.update({
        where: { id },
        data: {
          status: 'RESOLVED',
          verificationStartedAt: null,
          verificationRemindedAt: null,
          ...CLEARED_BLOCKER_DATA,
          rating: normalizedRating,
          resolutionFeedback: normalizedFeedback,
        },
      });

      await this.auditService.createAuditLog({
        req,
        actor: user,
        action: 'student.issue.verification_approved',
        targetType: 'Issue',
        targetId: id,
        metadata: {
          title: issue.title,
          rating: normalizedRating ?? null,
          assignedStaffId: issue.assignedStaffId,
          assignedDepartmentId: issue.assignedDepartmentId,
        },
      });

      const ratingSuffix = normalizedRating ? ` (${normalizedRating}/5 rating)` : '';
      await notifyStakeholders(`Student verified resolution for "${issue.title}"${ratingSuffix}.`);

      if (issue.location) {
        await this.notifications
          .notifyBuildingWatchers?.(
            issue.location,
            `Issue resolved in a building you watch: "${issue.title}" (${issue.location}).`,
            id,
            user.id,
          )
          .catch(() => undefined);
      }

      return updated;
    }

    const cleanReason = reason!.trim();
    const updated = await this.prisma.issue.update({
      where: { id },
      data: {
        status: 'IN_PROGRESS',
        verificationStartedAt: null,
        verificationRemindedAt: null,
      },
    });

    await this.prisma.comment.create({
      data: {
        issueId: id,
        authorId: user.id,
        isInternal: false,
        content: `[Verification Reopened] ${cleanReason}`,
      },
    });

    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: 'student.issue.verification_disputed',
      targetType: 'Issue',
      targetId: id,
      metadata: {
        title: issue.title,
        reason: cleanReason,
        assignedStaffId: issue.assignedStaffId,
        assignedDepartmentId: issue.assignedDepartmentId,
      },
    });

    await notifyStakeholders(
      `Verification disputed: "${issue.title}" was reopened by the reporter (${cleanReason}).`,
    );

    return updated;
  }
}
