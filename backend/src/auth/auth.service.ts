import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { RegisterDto, LoginDto } from '@smart-campus/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { Prisma } from '@prisma/client';
import type { AuthenticatedUser } from '../common/types/auth.types';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private prisma: PrismaService,
  ) {}

  async validateUser(
    email: string,
    pass: string,
  ): Promise<Omit<AuthenticatedUser, never> | null> {
    const user = await this.usersService.user({ email });
    if (user && (await bcrypt.compare(pass, user.password))) {
      const { password: _pw, ...result } = user;
      void _pw;
      return result;
    }
    return null;
  }

  async login(loginDto: LoginDto, ipAddress?: string, userAgent?: string) {
    const user = await this.validateUser(loginDto.email, loginDto.password);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Record login history
    await this.prisma.loginHistory.create({
      data: {
        userId: user.id,
        ipAddress: ipAddress || 'unknown',
        userAgent: userAgent || null,
      },
    });

    const payload = {
      email: user.email,
      sub: user.id,
      role: user.role,
      tokenVersion: user.tokenVersion ?? 0,
    };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }

  async register(registerDto: RegisterDto) {
    const existingUser = await this.usersService.user({
      email: registerDto.email,
    });
    if (existingUser) {
      throw new BadRequestException('User with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(registerDto.password, 10);

    const user = await this.usersService.createUser({
      email: registerDto.email,
      password: hashedPassword,
      name: registerDto.name,
    });

    const payload = {
      email: user.email,
      sub: user.id,
      role: user.role,
      tokenVersion: user.tokenVersion ?? 0,
    };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }

  async updateProfile(
    userId: string,
    data: { name?: string; departmentId?: string | null },
  ) {
    const updateData: Prisma.UserUpdateInput = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.departmentId !== undefined) {
      if (data.departmentId === null || data.departmentId === '') {
        updateData.department = { disconnect: true };
      } else {
        updateData.department = { connect: { id: data.departmentId } };
      }
    }

    const user = await this.usersService.updateUser({
      where: { id: userId },
      data: updateData,
    });

    // Return updated user profile info omitting password
    const { password: _pw, ...result } = user;
    void _pw;
    return result;
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const user = await this.usersService.user({ id: userId });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await this.usersService.updateUser({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return { success: true };
  }

  async getSecurityInfo(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        twoFactorEnabled: true,
        tokenVersion: true,
        updatedAt: true,
        createdAt: true,
      },
    });

    const loginHistory = await this.prisma.loginHistory.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    // Active sessions = count of unique IPs in last 24h
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentLogins = await this.prisma.loginHistory.findMany({
      where: { userId, createdAt: { gte: twentyFourHoursAgo } },
      distinct: ['ipAddress'],
    });

    return {
      twoFactorEnabled: user?.twoFactorEnabled || false,
      accountCreated: user?.createdAt,
      lastPasswordChange: user?.updatedAt,
      activeSessions: recentLogins.length,
      loginHistory: loginHistory.map((l) => ({
        id: l.id,
        ipAddress: l.ipAddress,
        userAgent: l.userAgent,
        timestamp: l.createdAt,
      })),
    };
  }

  async toggle2FA(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { twoFactorEnabled: !user.twoFactorEnabled },
    });

    return { twoFactorEnabled: updated.twoFactorEnabled };
  }

  async logoutAllDevices(userId: string) {
    // Bump the token version so all existing JWTs become invalid
    await this.prisma.user.update({
      where: { id: userId },
      data: { tokenVersion: { increment: 1 } },
    });

    // Clear all login history entries
    await this.prisma.loginHistory.deleteMany({ where: { userId } });

    return { success: true };
  }

  async getDepartments() {
    return this.usersService.getDepartments();
  }
}
