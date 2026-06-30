import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CommentsService {
  constructor(private prisma: PrismaService) {}

  async findAll(issueId: string) {
    return this.prisma.comment.findMany({
      where: { issueId },
      include: {
        author: { select: { id: true, name: true, email: true, role: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findOne(id: string) {
    return this.prisma.comment.findUnique({
      where: { id },
      include: {
        author: { select: { id: true, name: true, email: true, role: true } },
      },
    });
  }

  async create(issueId: string, authorId: string, content: string, isInternal: boolean = false, imageUrl?: string) {
    // Verify the issue exists
    const issue = await this.prisma.issue.findUnique({ where: { id: issueId } });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${issueId} not found`);
    }

    return this.prisma.comment.create({
      data: {
        issueId,
        authorId,
        content,
        isInternal,
        imageUrl,
      },
      include: {
        author: { select: { id: true, name: true, email: true, role: true } },
      },
    });
  }

  async remove(id: string) {
    try {
      return await this.prisma.comment.delete({ where: { id } });
    } catch {
      throw new NotFoundException(`Comment with ID ${id} not found`);
    }
  }
}
