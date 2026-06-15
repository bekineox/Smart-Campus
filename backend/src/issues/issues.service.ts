import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateIssueDto, UpdateIssueDto } from '@smart-campus/shared';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class IssuesService {
  // Service handling campus issue reports and verification flows
  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService
  ) {}

  async create(createIssueDto: CreateIssueDto, userId: string) {
    return this.prisma.issue.create({
      data: {
        ...createIssueDto,
        authorId: userId,
      },
      include: { author: { select: { name: true, email: true } } },
    });
  }

  async findAll() {
    return this.prisma.issue.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: { name: true, email: true } },
        assignedDepartment: true,
        upvotes: true,
      },
    });
  }

  async findOne(id: string) {
    const issue = await this.prisma.issue.findUnique({
      where: { id },
      include: {
        author: { select: { name: true, email: true } },
        assignedDepartment: true,
        upvotes: true,
      },
    });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }
    return issue;
  }

  async toggleUpvote(issueId: string, userId: string) {
    // Check if issue exists
    const issue = await this.prisma.issue.findUnique({ where: { id: issueId } });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${issueId} not found`);
    }

    // Check if upvote exists
    const existingUpvote = await this.prisma.upvote.findUnique({
      where: {
        userId_issueId: {
          userId,
          issueId,
        },
      },
    });

    if (existingUpvote) {
      // Remove upvote
      await this.prisma.upvote.delete({
        where: { id: existingUpvote.id },
      });
      return { message: 'Upvote removed', status: 'removed' };
    } else {
      // Add upvote
      await this.prisma.upvote.create({
        data: {
          userId,
          issueId,
        },
      });
      return { message: 'Upvote added', status: 'added' };
    }
  }

  async update(id: string, updateIssueDto: UpdateIssueDto) {
    try {
      const updatedIssue = await this.prisma.issue.update({
        where: { id },
        data: updateIssueDto,
      });

      // Send status change notification if status is updated
      if (updateIssueDto.status && updatedIssue.authorId) {
        let message = '';
        if (updateIssueDto.status === 'ASSIGNED') {
          message = 'Your report has been assigned.';
        } else if (updateIssueDto.status === 'IN_PROGRESS') {
          message = 'Your report is now in progress.';
        } else if (updateIssueDto.status === 'RESOLVED') {
          message = 'Your report has been resolved.';
        } else if (updateIssueDto.status === 'VERIFICATION') {
          message = 'Your report has been marked as fixed. Please verify.';
        } else if (updateIssueDto.status === 'REJECTED') {
          message = 'Your report has been rejected.';
        }

        if (message) {
          await this.notificationsService.create(updatedIssue.authorId, message);
        }
      }

      return updatedIssue;
    } catch (error) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }
  }

  async verify(id: string, resolved: boolean, userId: string, reason?: string) {
    const issue = await this.prisma.issue.findUnique({
      where: { id },
      include: { author: true },
    });

    if (!issue) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }

    if (issue.authorId !== userId) {
      throw new ForbiddenException('Only the author of this issue can verify resolution');
    }

    if (issue.status !== 'VERIFICATION') {
      throw new BadRequestException('Issue is not in verification status');
    }

    if (resolved) {
      const updated = await this.prisma.issue.update({
        where: { id },
        data: { status: 'RESOLVED' },
      });
      await this.notificationsService.create(updated.authorId, 'Your report has been resolved.');
      return updated;
    } else {
      const updatedDescription = reason 
        ? `${issue.description}\n\n❌ Verification Failed: ${reason}`
        : issue.description;

      const updated = await this.prisma.issue.update({
        where: { id },
        data: { 
          status: 'IN_PROGRESS',
          description: updatedDescription
        },
      });
      await this.notificationsService.create(updated.authorId, 'Your report is now in progress.');
      return updated;
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.issue.delete({
        where: { id },
      });
    } catch (error) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }
  }
}
