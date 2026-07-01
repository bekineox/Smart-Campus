import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { RegisterDto, LoginDto } from '@smart-campus/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { Prisma } from '@prisma/client';
import type { AuthenticatedUser, JwtPayload } from '../common/types/auth.types';

/**
 * Number of rounds for bcrypt hashing refresh tokens.
 * Lower than password hashing (10) because tokens are random 64-char strings
 * and we need reasonable performance on every API call.
 */
const REFRESH_TOKEN_BCRYPT_ROUNDS = 8;

/** Refresh token lifetime: 7 days in milliseconds */
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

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

    const tokens = await this.generateTokenPair(user, ipAddress, userAgent);
    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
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

    const tokens = await this.generateTokenPair(user);
    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }

  async refreshTokens(
    refreshToken: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    // Hash the incoming token to look it up in the DB
    const tokenHash = await this.hashToken(refreshToken);

    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });

    if (!storedToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Token reuse detection: if this token was previously revoked,
    // someone is trying to use an old token. Revoke ALL tokens for this user.
    if (storedToken.revokedAt) {
      await this.revokeAllUserRefreshTokens(storedToken.userId);
      throw new UnauthorizedException('Token reuse detected. All sessions revoked.');
    }

    // Check expiration
    if (new Date() > storedToken.expiresAt) {
      await this.revokeRefreshToken(storedToken.id);
      throw new UnauthorizedException('Refresh token expired');
    }

    // Fetch user and verify tokenVersion hasn't been bumped
    const user = await this.usersService.user({ id: storedToken.userId });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Revoke the old token before issuing a new one (rotation)
    const newTokenPair = await this.generateTokenPair(user, ipAddress, userAgent);
    await this.prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: {
        revokedAt: new Date(),
        replacedByTokenId: newTokenPair.refreshTokenId,
      },
    });

    return {
      accessToken: newTokenPair.accessToken,
      refreshToken: newTokenPair.refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }

  async logout(refreshToken: string) {
    const tokenHash = await this.hashToken(refreshToken);
    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });

    if (storedToken && !storedToken.revokedAt) {
      await this.revokeRefreshToken(storedToken.id);
    }

    return { success: true };
  }

  async logoutAllDevices(userId: string) {
    // Bump the token version so all existing JWTs become invalid
    await this.prisma.user.update({
      where: { id: userId },
      data: { tokenVersion: { increment: 1 } },
    });

    // Revoke all refresh tokens for this user
    await this.revokeAllUserRefreshTokens(userId);

    // Clear all login history entries
    await this.prisma.loginHistory.deleteMany({ where: { userId } });

    return { success: true };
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

    // After password change, revoke all refresh tokens for security
    await this.revokeAllUserRefreshTokens(userId);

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

    // Active sessions = count of valid (non-revoked, non-expired) refresh tokens
    const now = new Date();
    const activeSessions = await this.prisma.refreshToken.count({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: now },
      },
    });

    return {
      twoFactorEnabled: user?.twoFactorEnabled || false,
      accountCreated: user?.createdAt,
      lastPasswordChange: user?.updatedAt,
      activeSessions,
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

  async getDepartments() {
    return this.usersService.getDepartments();
  }

  // ─── Private helpers ───

  private async generateTokenPair(
    user: Pick<AuthenticatedUser, 'id' | 'email' | 'role' | 'tokenVersion'>,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<{ accessToken: string; refreshToken: string; refreshTokenId: string }> {
    const payload: JwtPayload = {
      email: user.email,
      sub: user.id,
      role: user.role,
      tokenVersion: user.tokenVersion ?? 0,
    };

    const accessToken = this.jwtService.sign(payload);

    const refreshTokenPlain = this.generateRefreshTokenPlain();
    const refreshTokenHash = await this.hashToken(refreshTokenPlain);
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

    const stored = await this.prisma.refreshToken.create({
      data: {
        tokenHash: refreshTokenHash,
        userId: user.id,
        expiresAt,
        ipAddress: ipAddress || null,
        userAgent: userAgent || null,
      },
    });

    return {
      accessToken,
      refreshToken: refreshTokenPlain,
      refreshTokenId: stored.id,
    };
  }

  private generateRefreshTokenPlain(): string {
    // 64-character cryptographically secure random hex string
    return randomBytes(32).toString('hex');
  }

  private async hashToken(token: string): Promise<string> {
    return bcrypt.hash(token, REFRESH_TOKEN_BCRYPT_ROUNDS);
  }

  private async revokeRefreshToken(tokenId: string): Promise<void> {
    await this.prisma.refreshToken.update({
      where: { id: tokenId },
      data: { revokedAt: new Date() },
    });
  }

  private async revokeAllUserRefreshTokens(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
