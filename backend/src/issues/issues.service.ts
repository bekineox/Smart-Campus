import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
  Inject,
} from '@nestjs/common';
import { ImpactLevel, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateIssueDto,
  UpdateIssueDto,
  MarkAffectedDto,
} from './dto';
import { NotificationsService } from '../notifications/notifications.service';
import {
  IImageStorage,
  IMAGE_STORAGE_TOKEN,
} from '../domain';
import {
  buildAffectedBreakdown,
  calculateImpactLevel,
  IMPACT_LEVEL_RANK,
} from './impact.utils';

const issueInclude = {
  author: { select: { name: true, email: true } },
  assignedDepartment: true,
  assignedStaff: { select: { id: true, name: true, email: true } },
  upvotes: true,
  images: true,
} satisfies Prisma.IssueInclude;

@Injectable()
export class IssuesService {
  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
    @Inject(IMAGE_STORAGE_TOKEN) private imageStorage: IImageStorage,
  ) {}

  async create(createIssueDto: CreateIssueDto, userId: string, files?: Express.Multer.File[]) {
    let assignedDepartmentId = undefined;
    let initialStatus = 'REPORTED';

    const categoryToDeptName: Record<string, string[]> = {
      DORMITORY: ['Dormitory', 'Housing', 'Dorm Maintenance'],
      WATER: ['Water', 'Plumbing'],
      ELECTRICITY: ['Electricity', 'Electrical'],
      CLASSROOM: ['Classroom', 'Facilities', 'Maintenance'],
      CAFETERIA: ['Cafeteria', 'Dining'],
      ENVIRONMENT: ['Environment', 'Landscaping', 'Cleaning'],
      SECURITY: ['Security', 'Campus Safety'],
    };

    const targetDeptNames = categoryToDeptName[createIssueDto.category] || [];

    if (targetDeptNames.length > 0) {
      const departments = await this.prisma.department.findMany({
        where: { isOperational: true },
      });

      const match = departments.find((d) =>
        targetDeptNames.some(
          (name) => d.name.toLowerCase() === name.toLowerCase(),
        ),
      );

      if (match) {
        assignedDepartmentId = match.id;
        initialStatus = 'ASSIGNED';
      }
    }

    const newIssue = await this.prisma.issue.create({
      data: {
        ...createIssueDto,
        authorId: userId,
        affectedStudentsCount: 0,
        supportVotesCount: 0,
        impactLevel: ImpactLevel.LOW,
        status: initialStatus,
        assignedDepartmentId,
      } as any,
      include: issueInclude,
    });

    // Upload images to storage if provided
    if (files && files.length > 0) {
      const uploadResults = await Promise.all(
        files.map((file) =>
          this.imageStorage.uploadImage(this.toImageFile(file), 'smart-campus/issues'),
        ),
      );

      await Promise.all(
        uploadResults.map((result) =>
          this.prisma.issueImage.create({
            data: {
              secure_url: result.url,
              public_id: result.publicId,
              issueId: newIssue.id,
            },
          }),
        ),
      );
    }

    // Refetch to include newly created images
    const issueWithImages = await this.prisma.issue.findUnique({
      where: { id: newIssue.id },
      include: issueInclude,
    });

    // Notify admins of new issue
    await this.notificationsService.notifyAdmins(
      `A new issue "${newIssue.title}" has been reported.`,
      newIssue.id,
    );

    // Notify department managers if automatically routed
    if (assignedDepartmentId) {
      await this.notificationsService.notifyDepartmentManagers(
        assignedDepartmentId,
        `A new issue "${newIssue.title}" has been routed to your department.`,
        newIssue.id,
      );
    }

    return issueWithImages;
  }

  async findAll(
    userId?: string,
    role?: string,
    departmentId?: string | null,
    isManager?: boolean,
    sortBy?: string,
    sortOrder?: string,
  ) {
    const validSortBy = [
      'impactLevel',
      'affectedStudentsCount',
      'supportVotesCount',
      'createdAt',
    ] as const;
    const validSortOrder = ['asc', 'desc'] as const;

    const isValidSortBy = (v: string | undefined): v is typeof validSortBy[number] =>
      v !== undefined && validSortBy.includes(v as typeof validSortBy[number]);
    const isValidSortOrder = (v: string | undefined): v is typeof validSortOrder[number] =>
      v !== undefined && validSortOrder.includes(v as typeof validSortOrder[number]);

    const order: typeof validSortOrder[number] = isValidSortOrder(sortOrder) ? sortOrder : 'desc';

    const where: Prisma.IssueWhereInput = {};
    if (role === 'STAFF') {
      if (isManager) {
        where.assignedDepartmentId = departmentId || undefined;
      } else {
        where.assignedStaffId = userId;
      }
    }

    if (isValidSortBy(sortBy) && sortBy === 'impactLevel') {
      const issues = await this.prisma.issue.findMany({
        where,
        include: issueInclude,
      });
      const sorted = issues.sort((a, b) => {
        // Provide a default rank (e.g., 0) if impactLevel is not found, to prevent runtime errors
        const rankA = IMPACT_LEVEL_RANK[a.impactLevel] ?? 0;
        const rankB = IMPACT_LEVEL_RANK[b.impactLevel] ?? 0;
        const diff = rankA - rankB;
        return order === 'asc' ? diff : -diff;
      });

      return sorted;
    }

    const orderBy: Prisma.IssueOrderByWithRelationInput = isValidSortBy(sortBy)
      ? { [sortBy]: order }
      : { createdAt: 'desc' };

    const issues = await this.prisma.issue.findMany({
      where,
      orderBy,
      include: issueInclude,
    });

    return issues;
  }

  async findOne(id: string, userId?: string, role?: string) {
    const issue = await this.prisma.issue.findUnique({
      where: { id },
      include: {
        ...issueInclude,
        impacts: userId
          ? { where: { studentId: userId }, select: { id: true } }
          : false,
        comments: {
          where: role !== 'STAFF' && role !== 'ADMIN' ? { isInternal: false } : undefined,
          include: {
            author: { select: { id: true, name: true, email: true, role: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!issue) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }

    const { impacts, ...rest } = issue;

    const result = {
      ...rest,
      isAffected: userId ? (impacts?.length ?? 0) > 0 : undefined,
    };


    return result;
  }

  async getImpactSummary(id: string, userId?: string) {
    const issue = await this.prisma.issue.findUnique({
      where: { id },
      select: {
        affectedStudentsCount: true,
        supportVotesCount: true,
        impactLevel: true,
        impacts: userId
          ? { where: { studentId: userId }, select: { id: true } }
          : false,
      },
    });

    if (!issue) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }

    const { impacts, ...summary } = issue as typeof issue & {
      impacts?: Array<{ id: string }>;
    };

    return {
      ...summary,
      isAffected: userId ? (impacts?.length ?? 0) > 0 : undefined,
    };
  }

  async getAffectedBreakdown(id: string) {
    const issue = await this.prisma.issue.findUnique({ where: { id } });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }

    const impacts = await this.prisma.issueImpact.findMany({
      where: { issueId: id },
      select: { building: true, floor: true },
    });

    return buildAffectedBreakdown(impacts);
  }

  async markAffected(issueId: string, studentId: string, dto: MarkAffectedDto) {
    const issue = await this.prisma.issue.findUnique({
      where: { id: issueId },
    });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${issueId} not found`);
    }

    const existing = await this.prisma.issueImpact.findUnique({
      where: { studentId_issueId: { studentId, issueId } },
    });

    if (existing) {
      throw new ConflictException(
        'You have already marked yourself as affected for this issue',
      );
    }

    await this.prisma.issueImpact.create({
      data: {
        issueId,
        studentId,
        building: dto.building,
        floor: dto.floor,
      },
    });

    return this.recalculateAndReturnImpact(issueId, studentId);
  }

  async removeAffected(issueId: string, studentId: string) {
    const existing = await this.prisma.issueImpact.findUnique({
      where: { studentId_issueId: { studentId, issueId } },
    });

    if (!existing) {
      throw new NotFoundException(
        'You have not marked yourself as affected for this issue',
      );
    }

    await this.prisma.issueImpact.delete({ where: { id: existing.id } });
    return this.recalculateAndReturnImpact(issueId, studentId);
  }

  private async recalculateAndReturnImpact(issueId: string, userId?: string) {
    const count = await this.prisma.issueImpact.count({ where: { issueId } });
    const impactLevel = calculateImpactLevel(count);

    const updated = await this.prisma.issue.update({
      where: { id: issueId },
      data: { affectedStudentsCount: count, impactLevel },
      select: {
        affectedStudentsCount: true,
        supportVotesCount: true,
        impactLevel: true,
      },
    });

    let isAffected: boolean | undefined;
    if (userId) {
      const record = await this.prisma.issueImpact.findUnique({
        where: { studentId_issueId: { studentId: userId, issueId } },
      });
      isAffected = !!record;
    }

    return { ...updated, isAffected };
  }

  async toggleUpvote(issueId: string, userId: string) {
    const issue = await this.prisma.issue.findUnique({
      where: { id: issueId },
    });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${issueId} not found`);
    }

    const existingUpvote = await this.prisma.upvote.findUnique({
      where: { userId_issueId: { userId, issueId } },
    });

    if (existingUpvote) {
      await this.prisma.$transaction([
        this.prisma.upvote.delete({ where: { id: existingUpvote.id } }),
        this.prisma.issue.update({
          where: { id: issueId },
          data: { supportVotesCount: { decrement: 1 } },
        }),
      ]);
      return { message: 'Upvote removed', status: 'removed' };
    }

    await this.prisma.$transaction([
      this.prisma.upvote.create({ data: { userId, issueId } }),
      this.prisma.issue.update({
        where: { id: issueId },
        data: { supportVotesCount: { increment: 1 } },
      }),
    ]);
    return { message: 'Upvote added', status: 'added' };
  }

  async update(id: string, updateIssueDto: UpdateIssueDto, files?: Express.Multer.File[]) {
    try {
      // Handle image replacement if new files are provided
      if (files && files.length > 0) {
        const existingImages = await this.prisma.issueImage.findMany({
          where: { issueId: id },
        });

        // Delete old images from storage
        await Promise.all(
          existingImages.map((img) =>
            this.imageStorage.deleteImage(img.public_id).catch(() => {
              // Swallow — image may already be deleted
            }),
          ),
        );

        // Delete old image records from DB
        await this.prisma.issueImage.deleteMany({
          where: { issueId: id },
        });

        // Upload new images to storage
        const uploadResults = await Promise.all(
          files.map((file) =>
            this.imageStorage.uploadImage(this.toImageFile(file), 'smart-campus/issues'),
          ),
        );

        // Create new image records
        await Promise.all(
          uploadResults.map((result) =>
            this.prisma.issueImage.create({
              data: {
                secure_url: result.url,
                public_id: result.publicId,
                issueId: id,
              },
            }),
          ),
        );
      }

      if (updateIssueDto.status) {
        const issue = await this.prisma.issue.findUnique({ where: { id } });
        if (!issue) {
          throw new NotFoundException(`Issue with ID ${id} not found`);
        }
        // Skip validation if the status isn't actually changing (e.g. re-assigning to a different department)
        if (issue.status !== updateIssueDto.status) {
          this.validateStatusTransition(issue.status, updateIssueDto.status);
        }
      }

      const updatedIssue = await this.prisma.issue.update({
        where: { id },
        data: updateIssueDto as any,
        include: issueInclude,
      });

      if (updateIssueDto.status && updatedIssue.authorId) {
        let message = '';
        if (updateIssueDto.status === 'ASSIGNED')
          message = 'Your report has been assigned.';
        else if (updateIssueDto.status === 'IN_PROGRESS')
          message = 'Your report is now in progress.';
        else if (updateIssueDto.status === 'RESOLVED')
          message = 'Your report has been resolved.';
        else if (updateIssueDto.status === 'VERIFICATION') {
          message = 'Your report has been marked as fixed. Please verify.';
        } else if (updateIssueDto.status === 'REJECTED')
          message = 'Your report has been rejected.';

        if (message) {
          await this.notificationsService.create(
            updatedIssue.authorId,
            message,
          );
        }
      }

      if (updateIssueDto.assignedStaffId) {
        await this.notificationsService.create(
          updateIssueDto.assignedStaffId,
          `You have been assigned to the issue: "${updatedIssue.title}"`,
          id,
        );
      }

      if (updateIssueDto.assignedDepartmentId) {
        await this.notificationsService.notifyDepartmentManagers(
          updateIssueDto.assignedDepartmentId,
          `The issue "${updatedIssue.title}" has been manually routed to your department.`,
          id,
        );
      }

      return updatedIssue;
    } catch (e) {
      // Re-throw known HTTP exceptions (validation errors, not-found, etc.)
      if (e instanceof NotFoundException || e instanceof BadRequestException || e instanceof ForbiddenException) {
        throw e;
      }
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }
  }

  async verify(
    id: string,
    resolved: boolean,
    userId: string,
    reason?: string,
    rating?: number,
    feedback?: string,
  ) {
    const issue = await this.prisma.issue.findUnique({
      where: { id },
      include: { author: true },
    });

    if (!issue) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }

    if (issue.authorId !== userId) {
      throw new ForbiddenException(
        'Only the author of this issue can verify resolution',
      );
    }

    if (issue.status !== 'VERIFICATION') {
      throw new BadRequestException('Issue is not in verification status');
    }

    if (resolved) {
      const updated = await this.prisma.issue.update({
        where: { id },
        data: {
          status: 'RESOLVED',
          rating: rating !== undefined ? rating : undefined,
          resolutionFeedback: feedback !== undefined ? feedback : undefined,
        },
      });
      await this.notificationsService.create(
        updated.authorId,
        'Your report has been resolved.',
        id,
      );
      return updated;
    }

    const updatedDescription = reason
      ? `${issue.description}\n\n❌ Verification Failed: ${reason}`
      : issue.description;

    const updated = await this.prisma.issue.update({
      where: { id },
      data: { status: 'IN_PROGRESS', description: updatedDescription },
    });
    await this.notificationsService.create(
      updated.authorId,
      'Your report is now in progress.',
      id,
    );
    return updated;
  }

  async remove(id: string) {
    const issue = await this.prisma.issue.findUnique({
      where: { id },
      include: { images: true },
    });

    if (!issue) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }

    // Delete all images from storage
    await Promise.all(
      issue.images.map((img) =>
        this.imageStorage.deleteImage(img.public_id).catch(() => {
          // Swallow errors — don't block deletion if image is already gone
        }),
      ),
    );

    // Delete after-image from storage if present
    if (issue.afterImagePublicId) {
      await this.imageStorage
        .deleteImage(issue.afterImagePublicId)
        .catch(() => {
          /* swallow */
        });
    }

    return this.prisma.issue.delete({ where: { id } });
  }

  async getDepartmentStats(
    userId: string,
    departmentId: string | null | undefined,
    isManager: boolean,
  ) {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const where: Prisma.IssueWhereInput = isManager
      ? { assignedDepartmentId: departmentId || undefined }
      : { assignedStaffId: userId };

    const [assigned, inProgress, overdue, resolvedThisMonth] =
      await Promise.all([
        this.prisma.issue.count({
          where: {
            ...where,
            status: { not: 'REPORTED' },
          },
        }),
        this.prisma.issue.count({
          where: {
            ...where,
            status: 'IN_PROGRESS',
          },
        }),
        this.prisma.issue.count({
          where: {
            ...where,
            status: 'IN_PROGRESS',
            updatedAt: { lt: sevenDaysAgo },
          },
        }),
        this.prisma.issue.count({
          where: {
            ...where,
            status: 'RESOLVED',
            updatedAt: { gte: monthStart },
          },
        }),
      ]);

    return {
      assigned,
      inProgress,
      overdue,
      resolvedThisMonth,
    };
  }

  async getDepartmentAnalytics(
    departmentId: string | null | undefined,
    userId: string,
    isManager: boolean,
  ) {
    const where: Prisma.IssueWhereInput = {};
    if (departmentId) {
      where.assignedDepartmentId = departmentId;
    } else {
      where.assignedStaffId = userId;
    }

    const issues = await this.prisma.issue.findMany({
      where,
      select: {
        id: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        rating: true,
      },
    });

    const openIssues = issues.filter(
      (issue) => !['RESOLVED', 'REJECTED'].includes(issue.status),
    ).length;

    const resolvedIssuesList = issues.filter(
      (issue) => issue.status === 'RESOLVED',
    );
    const resolvedIssues = resolvedIssuesList.length;

    let averageResolutionTimeMs = 0;
    if (resolvedIssues > 0) {
      const totalMs = resolvedIssuesList.reduce((sum, issue) => {
        const duration =
          new Date(issue.updatedAt).getTime() -
          new Date(issue.createdAt).getTime();
        return sum + Math.max(0, duration);
      }, 0);
      averageResolutionTimeMs = totalMs / resolvedIssues;
    }

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const overdueIssues = issues.filter(
      (issue) =>
        ['ASSIGNED', 'IN_PROGRESS'].includes(issue.status) &&
        new Date(issue.updatedAt) < sevenDaysAgo,
    ).length;

    const issuesWithRating = resolvedIssuesList.filter(
      (issue) => issue.rating !== null && issue.rating !== undefined,
    );
    let studentSatisfaction = 0;
    let averageRating = 0;
    if (issuesWithRating.length > 0) {
      const sumRating = issuesWithRating.reduce(
        (sum, issue) => sum + (issue.rating ?? 0),
        0,
      );
      averageRating = sumRating / issuesWithRating.length;
      studentSatisfaction = Math.round((averageRating / 5) * 100);
    }

    let scoreboard: any[] | null = null;
    if (isManager && departmentId) {
      const staffMembers = await this.prisma.user.findMany({
        where: {
          role: 'STAFF',
          departmentId: departmentId,
        },
        select: {
          id: true,
          name: true,
          assignedIssues: {
            where: {
              status: 'RESOLVED',
            },
            select: {
              rating: true,
            },
          },
        },
      });

      scoreboard = staffMembers.map((staff) => {
        const resolvedCount = staff.assignedIssues.length;
        const ratedIssues = staff.assignedIssues.filter(
          (issue) => issue.rating !== null && issue.rating !== undefined,
        );
        let averageRating = 0;
        if (ratedIssues.length > 0) {
          const sumRating = ratedIssues.reduce(
            (sum, issue) => sum + (issue.rating ?? 0),
            0,
          );
          averageRating = Number((sumRating / ratedIssues.length).toFixed(1));
        }

        return {
          id: staff.id,
          name: staff.name,
          resolvedCount,
          averageRating: ratedIssues.length > 0 ? averageRating : null,
          ratingsCount: ratedIssues.length,
        };
      });

      scoreboard.sort((a, b) => {
        if (b.resolvedCount !== a.resolvedCount) {
          return b.resolvedCount - a.resolvedCount;
        }
        return (b.averageRating ?? 0) - (a.averageRating ?? 0);
      });
    }

    return {
      openIssues,
      resolvedIssues,
      averageResolutionTimeMs,
      overdueIssues,
      studentSatisfaction,
      averageRating,
      ratingsCount: issuesWithRating.length,
      scoreboard,
    };
  }


  validateStatusTransition(currentStatus: string, newStatus: string) {
    const validStatuses = [
      'REPORTED',
      'ASSIGNED',
      'IN_PROGRESS',
      'VERIFICATION',
      'RESOLVED',
      'REJECTED',
    ];
    if (!validStatuses.includes(newStatus)) {
      throw new BadRequestException(`Invalid status: ${newStatus}`);
    }

    const statusProgression: Record<string, string[]> = {
      REPORTED: ['ASSIGNED', 'REJECTED'],
      ASSIGNED: ['IN_PROGRESS'],
      IN_PROGRESS: ['VERIFICATION'],
      VERIFICATION: [],
      RESOLVED: [],
      REJECTED: [],
    };

    const allowedNextStatuses = statusProgression[currentStatus] || [];
    if (!allowedNextStatuses.includes(newStatus)) {
      throw new BadRequestException(
        `Cannot change status from ${currentStatus} to ${newStatus}. ` +
          `Allowed statuses: ${allowedNextStatuses.join(', ') || 'none (final state)'}`,
      );
    }
  }

  async updateStatus(
    issueId: string,
    newStatus: string,
    userId: string,
    isManager: boolean = false,
  ): Promise<any> {
    const issue = await this.prisma.issue.findUnique({
      where: { id: issueId },
    });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${issueId} not found`);
    }

    if (!isManager && issue.assignedStaffId !== userId && issue.assignedStaffId !== null) {
      throw new ForbiddenException(
        'You can only update the status of issues assigned to you.',
      );
    }

    if (newStatus === 'VERIFICATION' && !issue.afterImageUrl) {
      throw new BadRequestException(
        'A completion photo must be uploaded before submitting for verification.',
      );
    }

    this.validateStatusTransition(issue.status, newStatus);

    const updateData: any = { status: newStatus };
    
    // Auto-assign if an unassigned issue is moved to IN_PROGRESS by a staff member
    if (!isManager && issue.assignedStaffId === null && newStatus === 'IN_PROGRESS') {
      updateData.assignedStaffId = userId;
    }

    const updated = await this.prisma.issue.update({
      where: { id: issueId },
      data: updateData,
    });

    if (newStatus === 'VERIFICATION') {
      await this.notificationsService.create(
        issue.authorId,
        'Your report has been marked as fixed. Please verify.',
        issueId,
      );
    } else if (newStatus === 'IN_PROGRESS') {
      await this.notificationsService.create(
        issue.authorId,
        'Your report is now in progress.',
        issueId,
      );
    }

    return updated;
  }

  async uploadAfterPhoto(
    issueId: string,
    file: Express.Multer.File,
    userId: string,
    isManager: boolean = false,
  ) {
    const issue = await this.prisma.issue.findUnique({
      where: { id: issueId },
    });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${issueId} not found`);
    }

    if (!isManager && issue.assignedStaffId !== userId) {
      throw new ForbiddenException(
        'You can only upload photos for issues assigned to you.',
      );
    }

    // Delete old after-photo from storage if present
    if (issue.afterImagePublicId) {
      await this.imageStorage
        .deleteImage(issue.afterImagePublicId)
        .catch(() => {
          /* swallow */
        });
    }

    // Upload new after-photo to storage
    const result = await this.imageStorage.uploadImage(
      this.toImageFile(file),
      'smart-campus/issues',
    );

    return this.prisma.issue.update({
      where: { id: issueId },
      data: {
        afterImageUrl: result.url,
        afterImagePublicId: result.publicId,
      },
    });
  }

  private toImageFile(file: Express.Multer.File): import('../domain').ImageFile {
    return {
      buffer: file.buffer,
      originalName: file.originalname,
      mimeType: file.mimetype,
    };
  }
}
