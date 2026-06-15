import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateIssueDto, UpdateIssueDto } from '@smart-campus/shared';

@Injectable()
export class IssuesService {
  constructor(private prisma: PrismaService) {}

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
      },
    });
  }

  async findOne(id: string) {
    const issue = await this.prisma.issue.findUnique({
      where: { id },
      include: {
        author: { select: { name: true, email: true } },
        assignedDepartment: true,
      },
    });
    if (!issue) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }
    return issue;
  }

  async update(id: string, updateIssueDto: UpdateIssueDto) {
    try {
      return await this.prisma.issue.update({
        where: { id },
        data: updateIssueDto,
      });
    } catch (error) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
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
