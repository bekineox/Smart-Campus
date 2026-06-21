import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { User, Prisma } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async user(
    userWhereUniqueInput: Prisma.UserWhereUniqueInput,
  ): Promise<any | null> {
    return this.prisma.user.findUnique({
      where: userWhereUniqueInput,
      include: {
        department: true,
      },
    });
  }

  async updateUser(params: {
    where: Prisma.UserWhereUniqueInput;
    data: Prisma.UserUpdateInput;
  }): Promise<any> {
    return this.prisma.user.update({
      where: params.where,
      data: params.data,
      include: {
        department: true,
      },
    });
  }

  async createUser(data: Prisma.UserCreateInput): Promise<User> {
    return this.prisma.user.create({
      data,
    });
  }

  async getDepartments() {
    return this.prisma.department.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async findAllUsers() {
    return this.prisma.user.findMany({
      include: {
        department: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findDepartmentStaff(departmentId: string) {
    return this.prisma.user.findMany({
      where: {
        role: 'STAFF',
        departmentId,
        isManager: false,
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async createDepartment(name: string) {
    return this.prisma.department.create({
      data: { name, isOperational: true },
    });
  }

  async deleteDepartment(id: string) {
    return this.prisma.department.delete({
      where: { id },
    });
  }
}
