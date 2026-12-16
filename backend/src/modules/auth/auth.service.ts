import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import type { Request, Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import {
  LogoutSchema,
  normalizeStaffSpecialty,
  NotificationPreferencesSchema,
  REFRESH_TOKEN_COOKIE,
  RefreshTokenSchema,
  SavedCampusZonesSchema,
  StaffAvailabilityEnum,
  StaffSpecialtySchema,
  type AuthenticatedUser,
  type ForgotPasswordDto,
  type LoginDto,
  type RegisterDto,
  type ResetPasswordDto,
  type ShiftHandoffDto,
  type StaffAvailability,
} from '@smart-campus/shared';
import { z } from 'zod';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuditService } from '../../common/services/audit.service';
import { getClientIp, getUserAgent } from '../../common/utils/request-meta';
import { PrismaService } from '../../prisma/prisma.service';
import { BuildingWatchService } from '../issues/building-watch.service';
import { NotificationPreferencesService } from '../notifications/notification-preferences.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuthTokenService } from './auth-token.service';
import { PasswordResetService } from './password-reset.service';

export const UpdateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    availability: StaffAvailabilityEnum.optional(),
    specialty: StaffSpecialtySchema,
    savedZones: SavedCampusZonesSchema.optional(),
    notificationPreferences: NotificationPreferencesSchema.partial().optional(),
  })
  .strict();

export type UpdateProfileDto = z.infer<typeof UpdateProfileSchema>;

const FORGOT_PASSWORD_GENERIC_RESPONSE = {
  ok: true,
  message:
    'If an active account matches that email, password reset instructions have been sent.',
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenService: AuthTokenService,
    private readonly passwordResetService: PasswordResetService,
    private readonly buildingWatchService: BuildingWatchService,
    private readonly notificationPreferencesService: NotificationPreferencesService,
    private readonly notificationsService: NotificationsService,
    @Optional() private readonly jwtAuthGuard?: JwtAuthGuard,
    @Optional() private readonly auditService?: AuditService,
  ) {}

  private getGoogleClientId(): string | undefined {
    const raw = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    const trimmed = raw?.trim();
    if (!trimmed || trimmed === 'dummy_client_id') {
      return undefined;
    }
    return trimmed;
  }

  private parseOrigin(raw: string | undefined): string | null {
    if (!raw) return null;
    try {
      const parsed = new URL(raw.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return null;
      }
      return parsed.origin;
    } catch {
      return null;
    }
  }

  private getAllowedAppOrigins(): string[] {
    const rawList = process.env.CORS_ORIGINS
      ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
      : process.env.NODE_ENV === 'production'
        ? []
        : ['http://localhost:3000', 'http://127.0.0.1:3000'];

    const origins: string[] = [];
    for (const item of rawList) {
      const origin = this.parseOrigin(item);
      if (origin && !origins.includes(origin)) {
        origins.push(origin);
      }
    }
    return origins;
  }

  private resolveRequestOrigin(req: Request): string {
    const configured =
      this.parseOrigin(process.env.APP_URL) ||
      this.parseOrigin(process.env.FRONTEND_URL) ||
      this.parseOrigin(process.env.NEXT_PUBLIC_APP_URL);
    if (configured) return configured;

    const allowedOrigins = this.getAllowedAppOrigins();
    const headerOrigin = this.parseOrigin(
      typeof req.headers?.origin === 'string' ? req.headers.origin : undefined,
    );
    if (headerOrigin && allowedOrigins.includes(headerOrigin)) {
      return headerOrigin;
    }

    const forwardedHostHeader = req.headers?.['x-forwarded-host'];
    const forwardedHost = (Array.isArray(forwardedHostHeader)
      ? forwardedHostHeader[0]
      : forwardedHostHeader)
      ?.split(',')[0]
      ?.trim();
    const forwardedProtoHeader = req.headers?.['x-forwarded-proto'];
    const forwardedProto =
      (Array.isArray(forwardedProtoHeader) ? forwardedProtoHeader[0] : forwardedProtoHeader)
        ?.split(',')[0]
        ?.trim()
        ?.toLowerCase() || 'https';

    if (forwardedHost && (forwardedProto === 'http' || forwardedProto === 'https')) {
      const candidate = this.parseOrigin(`${forwardedProto}://${forwardedHost}`);
      if (candidate && allowedOrigins.includes(candidate)) {
        return candidate;
      }
    }

    const host = typeof req.get === 'function' ? req.get('host') : undefined;
    if (host) {
      const candidate = this.parseOrigin(`${req.protocol || 'http'}://${host}`);
      if (candidate && allowedOrigins.includes(candidate)) {
        return candidate;
      }
    }

    if (allowedOrigins.length > 0) {
      return allowedOrigins[0];
    }

    if (process.env.NODE_ENV === 'production') {
      throw new ServiceUnavailableException(
        'Application origin is not configured for password reset links.',
      );
    }

    return 'http://localhost:3000';
  }

  private async resolveOptionalUser(req: Request): Promise<AuthenticatedUser | null> {
    if (!this.jwtAuthGuard) return null;
    return this.jwtAuthGuard.resolveUserFromRequest(req).catch(() => null);
  }

  async login(dto: LoginDto, req: Request, res: Response) {
    const normalizedEmail = this.tokenService.normalizeEmail(dto.email);
    const ipAddress = getClientIp(req);

    const user = await this.prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive',
        },
      },
      include: { department: true },
    });

    if (!user || !(await bcrypt.compare(dto.password, user.password))) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.isActive === false) {
      throw new ForbiddenException(
        'This account has been suspended. Please contact a campus administrator.',
      );
    }

    const userAgent = getUserAgent(req) || undefined;
    const tokens = await this.tokenService.generateTokenPair(user, ipAddress, userAgent);
    await this.tokenService.recordLoginHistorySafely(user.id, ipAddress, userAgent);

    this.tokenService.setAuthCookies(res, tokens, req);
    return {
      user: this.tokenService.serializeAuthUser(user),
    };
  }

  async register(dto: RegisterDto, req: Request, res: Response) {
    const ipAddress = getClientIp(req);
    const normalizedEmail = this.tokenService.normalizeEmail(dto.email);

    const existingUser = await this.prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive',
        },
      },
    });

    if (existingUser) {
      throw new BadRequestException('User with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        password: hashedPassword,
        name: dto.name.trim(),
      },
    });

    const userAgent = getUserAgent(req) || undefined;
    const tokens = await this.tokenService.generateTokenPair(user, ipAddress, userAgent);
    await this.tokenService.recordLoginHistorySafely(user.id, ipAddress, userAgent);

    this.tokenService.setAuthCookies(res, tokens, req);
    return {
      user: this.tokenService.serializeAuthUser(user),
    };
  }

  async googleLogin(tokenRaw: unknown, req: Request, res: Response) {
    const ipAddress = getClientIp(req);
    const clientId = this.getGoogleClientId();
    if (!clientId) {
      throw new ServiceUnavailableException('Google authentication is not configured on the server.');
    }

    const token = typeof tokenRaw === 'string' ? tokenRaw.trim() : '';
    if (!token) {
      throw new BadRequestException('Token is required');
    }

    let payload;
    try {
      const client = new OAuth2Client(clientId);
      const ticket = await client.verifyIdToken({
        idToken: token,
        audience: clientId,
      });
      payload = ticket.getPayload();
    } catch {
      throw new UnauthorizedException('Invalid or expired Google token');
    }

    if (!payload || !payload.email) {
      throw new UnauthorizedException('Invalid Google token');
    }

    if (!payload.email_verified) {
      throw new UnauthorizedException('Google account email is not verified');
    }

    const email = this.tokenService.normalizeEmail(payload.email);
    const name = payload.name || email.split('@')[0];

    let user = await this.prisma.user.findUnique({
      where: { email },
      include: { department: true },
    });

    let createdNewAccount = false;
    if (!user) {
      const randomPassword = randomBytes(16).toString('hex');
      const hashedPassword = await bcrypt.hash(randomPassword, 10);

      user = await this.prisma.user.create({
        data: {
          email,
          name,
          password: hashedPassword,
          role: 'STUDENT',
        },
        include: { department: true },
      });
      createdNewAccount = true;
      await this.passwordResetService.recordPasswordLifecycleEvent({
        req,
        userId: user.id,
        action: 'auth.google.account_created',
        metadata: { authProvider: 'google' },
      });
    } else if (user.isActive === false) {
      throw new ForbiddenException(
        'This account has been suspended. Please contact a campus administrator.',
      );
    }

    const userAgent = getUserAgent(req) || undefined;
    await this.tokenService.recordLoginHistorySafely(user.id, ipAddress, userAgent);

    const tokens = await this.tokenService.generateTokenPair(user, ipAddress, userAgent);
    const hasPassword = createdNewAccount
      ? false
      : await this.passwordResetService.hasUserConfiguredPassword(user.id);

    this.tokenService.setAuthCookies(res, tokens, req);
    return {
      user: {
        ...this.tokenService.serializeAuthUser(user),
        hasPassword,
      },
    };
  }

  private readRefreshToken(body: unknown, req: Request): string | null {
    const cookieToken =
      typeof req.cookies?.[REFRESH_TOKEN_COOKIE] === 'string'
        ? req.cookies[REFRESH_TOKEN_COOKIE]
        : null;
    if (cookieToken) return cookieToken;

    const validated = RefreshTokenSchema.safeParse(body);
    return validated.success ? validated.data.refreshToken : null;
  }

  async refresh(body: unknown, req: Request, res: Response) {
    const fail = (message: string): never => {
      this.tokenService.clearAuthCookies(res, req);
      throw new UnauthorizedException(message);
    };

    const refreshToken = this.readRefreshToken(body, req);
    if (!refreshToken) {
      fail('Refresh token is required');
    }

    const tokenHash = this.tokenService.hashRefreshToken(refreshToken!);
    const ipAddress = getClientIp(req);
    const userAgent = getUserAgent(req) || undefined;
    const now = new Date();

    const rotationResult = await this.prisma.$transaction(async (tx) => {
      const tokenRecord = await tx.refreshToken.findUnique({
        where: { tokenHash },
        include: { user: true },
      });

      if (!tokenRecord) {
        return { ok: false as const, error: 'Invalid refresh token' };
      }

      if (tokenRecord.revokedAt !== null) {
        await tx.refreshToken.updateMany({
          where: { userId: tokenRecord.userId, revokedAt: null },
          data: { revokedAt: now },
        });
        await tx.user.update({
          where: { id: tokenRecord.userId },
          data: { tokenVersion: { increment: 1 } },
        });
        return { ok: false as const, error: 'Token reuse detected. All sessions revoked.' };
      }

      if (now > tokenRecord.expiresAt) {
        await tx.refreshToken.updateMany({
          where: { id: tokenRecord.id, revokedAt: null },
          data: { revokedAt: now },
        });
        return { ok: false as const, error: 'Refresh token expired' };
      }

      const user = tokenRecord.user;
      if (!user) {
        return { ok: false as const, error: 'User not found' };
      }

      if (user.isActive === false) {
        await tx.refreshToken.updateMany({
          where: { userId: tokenRecord.userId, revokedAt: null },
          data: { revokedAt: now },
        });
        return { ok: false as const, error: 'This account has been suspended.' };
      }

      const claimed = await tx.refreshToken.updateMany({
        where: { id: tokenRecord.id, revokedAt: null },
        data: { revokedAt: now },
      });
      if (claimed.count !== 1) {
        await tx.refreshToken.updateMany({
          where: { userId: tokenRecord.userId, revokedAt: null },
          data: { revokedAt: now },
        });
        await tx.user.update({
          where: { id: tokenRecord.userId },
          data: { tokenVersion: { increment: 1 } },
        });
        return { ok: false as const, error: 'Token reuse detected. All sessions revoked.' };
      }

      const newTokenPair = await this.tokenService.generateTokenPair(
        user,
        ipAddress,
        userAgent,
        tx,
      );

      await tx.refreshToken.update({
        where: { id: tokenRecord.id },
        data: { replacedByTokenId: newTokenPair.refreshTokenId },
      });

      return {
        ok: true as const,
        user,
        tokens: newTokenPair,
      };
    });

    if (!rotationResult.ok) {
      fail(rotationResult.error);
    }

    const okResult = rotationResult as Extract<typeof rotationResult, { ok: true }>;
    this.tokenService.setAuthCookies(res, okResult.tokens, req);
    return {
      user: this.tokenService.serializeAuthUser(okResult.user),
    };
  }

  async logout(body: unknown, req: Request, res: Response) {
    const cookieToken =
      typeof req.cookies?.[REFRESH_TOKEN_COOKIE] === 'string'
        ? req.cookies[REFRESH_TOKEN_COOKIE]
        : null;
    const bodyToken = LogoutSchema.safeParse(body);
    const refreshToken = cookieToken || (bodyToken.success ? bodyToken.data.refreshToken : null);

    if (refreshToken) {
      try {
        const tokenHash = this.tokenService.hashRefreshToken(refreshToken);
        const token = await this.prisma.refreshToken.findFirst({
          where: { tokenHash, revokedAt: null },
        });
        if (token) {
          await this.prisma.refreshToken.update({
            where: { id: token.id },
            data: { revokedAt: new Date() },
          });
        }
      } catch {
        // Best-effort logout
      }
    }

    this.tokenService.clearAuthCookies(res, req);
    return { success: true };
  }

  async logoutAllDevices(user: AuthenticatedUser, req: Request, res: Response) {
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        tokenVersion: { increment: 1 },
        refreshTokens: {
          updateMany: {
            where: { revokedAt: null },
            data: { revokedAt: new Date() },
          },
        },
      },
    });

    await this.auditService?.createAuditLog({
      req,
      actor: user,
      action: 'auth.logout_all_devices',
      targetType: 'User',
      targetId: user.id,
    });

    this.tokenService.clearAuthCookies(res, req);
    return { success: true };
  }

  async changePassword(
    user: AuthenticatedUser,
    body: { currentPassword?: unknown; newPassword?: unknown },
    req: Request,
    res: Response,
  ) {
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';
    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';

    if (!newPassword) {
      throw new BadRequestException('Missing passwords');
    }
    if (newPassword.length < 8) {
      throw new BadRequestException('New password must be at least 8 characters long');
    }

    const fullUser = await this.prisma.user.findUnique({ where: { id: user.id } });
    if (!fullUser) {
      throw new NotFoundException('User not found');
    }

    const userHasPassword = await this.passwordResetService.hasUserConfiguredPassword(user.id);
    if (userHasPassword) {
      if (!currentPassword) {
        throw new BadRequestException('Missing passwords');
      }
      const isMatch = await bcrypt.compare(currentPassword, fullUser.password);
      if (!isMatch) {
        throw new UnauthorizedException('Current password is incorrect');
      }
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        tokenVersion: { increment: 1 },
        refreshTokens: {
          updateMany: {
            where: { revokedAt: null },
            data: { revokedAt: new Date() },
          },
        },
      },
    });

    await this.passwordResetService.recordPasswordLifecycleEvent({
      req,
      userId: user.id,
      action: userHasPassword ? 'auth.password_changed' : 'auth.password_set',
      metadata: { mode: userHasPassword ? 'change' : 'initial_setup' },
    });

    this.tokenService.clearAuthCookies(res, req);
    return {
      success: true,
      mode: userHasPassword ? 'changed' : 'set',
    };
  }

  async forgotPassword(dto: ForgotPasswordDto, req: Request) {
    if (
      process.env.NODE_ENV === 'production' &&
      !this.passwordResetService.isEmailDeliveryConfigured()
    ) {
      throw new ServiceUnavailableException(
        'Password reset email delivery is not configured on the server.',
      );
    }

    const origin = this.resolveRequestOrigin(req);
    const normalizedEmail = this.tokenService.normalizeEmail(dto.email);
    const user = await this.prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive',
        },
      },
      select: {
        id: true,
        email: true,
        name: true,
        password: true,
        tokenVersion: true,
        isActive: true,
      },
    });

    if (!user || user.isActive === false) {
      return FORGOT_PASSWORD_GENERIC_RESPONSE;
    }

    const token = this.passwordResetService.createPasswordResetToken(user);
    const resetPath = `/reset-password?token=${encodeURIComponent(token)}`;
    const resetUrl = `${origin}${resetPath}`;

    const delivery = await this.passwordResetService.dispatchPasswordResetEmail({
      email: user.email,
      name: user.name,
      resetUrl,
    });

    await this.passwordResetService.recordPasswordLifecycleEvent({
      req,
      userId: user.id,
      action: 'auth.password_reset_requested',
      metadata: { delivery },
    });

    const authenticatedCaller = await this.resolveOptionalUser(req);
    if (
      process.env.NODE_ENV !== 'production' &&
      delivery === 'local' &&
      authenticatedCaller?.id === user.id
    ) {
      return {
        ...FORGOT_PASSWORD_GENERIC_RESPONSE,
        delivery,
        resetPath,
      };
    }

    return FORGOT_PASSWORD_GENERIC_RESPONSE;
  }

  async resetPassword(dto: ResetPasswordDto, req: Request, res: Response) {
    const verifiedUser = await this.passwordResetService.verifyPasswordResetToken(dto.token);
    if (!verifiedUser) {
      throw new BadRequestException('Invalid or expired password reset link.');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: verifiedUser.id },
      data: {
        password: hashedPassword,
        tokenVersion: { increment: 1 },
        refreshTokens: {
          updateMany: {
            where: { revokedAt: null },
            data: { revokedAt: new Date() },
          },
        },
      },
    });

    await this.passwordResetService.recordPasswordLifecycleEvent({
      req,
      userId: verifiedUser.id,
      action: 'auth.password_reset',
      metadata: { method: 'reset_token' },
    });

    this.tokenService.clearAuthCookies(res, req);
    return {
      success: true,
      message: 'Your password has been reset. You can now sign in with your new password.',
    };
  }

  async getProfile(user: AuthenticatedUser) {
    try {
      const dbUser = await this.prisma.user.findUnique({
        where: { id: user.id },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          departmentId: true,
          isManager: true,
          availability: true,
          specialty: true,
          department: { select: { id: true, name: true } },
        },
      });
      const baseUser = dbUser ?? user;
      const hasPassword = await this.passwordResetService.hasUserConfiguredPassword(user.id);
      if (baseUser.role === 'STUDENT') {
        const [savedZones, notificationPreferences] = await Promise.all([
          this.buildingWatchService.getStudentSavedZones(user.id),
          this.notificationPreferencesService.getPreferences(user.id),
        ]);
        return {
          ...baseUser,
          hasPassword,
          savedZones,
          notificationPreferences,
        };
      }
      return { ...baseUser, hasPassword };
    } catch {
      return user;
    }
  }

  async updateProfile(user: AuthenticatedUser, data: UpdateProfileDto, req: Request) {
    if (data.availability !== undefined && user.role !== 'STAFF') {
      throw new ForbiddenException('Only department staff can set shift availability.');
    }
    if (data.specialty !== undefined && user.role !== 'STAFF') {
      throw new ForbiddenException('Only department staff can set trade specialties.');
    }
    if (data.savedZones !== undefined && user.role !== 'STUDENT') {
      throw new ForbiddenException('Saved campus zones are only supported for student profiles.');
    }
    if (data.notificationPreferences !== undefined && user.role !== 'STUDENT') {
      throw new ForbiddenException(
        'Notification preferences are only supported for student profiles.',
      );
    }

    const { savedZones, notificationPreferences, specialty, ...restFields } = data;
    const normalizedSpecialty = normalizeStaffSpecialty(specialty);
    const userFields = {
      ...restFields,
      ...(normalizedSpecialty !== undefined ? { specialty: normalizedSpecialty } : {}),
    };

    if (
      Object.keys(userFields).length === 0 &&
      savedZones === undefined &&
      notificationPreferences === undefined
    ) {
      throw new BadRequestException('No valid profile fields provided');
    }

    let nextSavedZones: string[] | undefined;
    if (savedZones !== undefined) {
      nextSavedZones = await this.buildingWatchService.setStudentSavedZones(user, savedZones, req);
    }

    let nextNotificationPreferences;
    if (notificationPreferences !== undefined) {
      nextNotificationPreferences = await this.notificationPreferencesService.setPreferences(
        user,
        notificationPreferences,
        req,
      );
    }

    const updatedUser =
      Object.keys(userFields).length > 0
        ? await this.prisma.user.update({
            where: { id: user.id },
            data: userFields,
            select: {
              id: true,
              email: true,
              name: true,
              role: true,
              departmentId: true,
              isManager: true,
              availability: true,
              specialty: true,
              department: true,
            },
          })
        : await this.prisma.user.findUnique({
            where: { id: user.id },
            select: {
              id: true,
              email: true,
              name: true,
              role: true,
              departmentId: true,
              isManager: true,
              availability: true,
              specialty: true,
              department: true,
            },
          });

    if (user.role === 'STUDENT') {
      const [resolvedZones, resolvedPrefs] = await Promise.all([
        nextSavedZones !== undefined
          ? Promise.resolve(nextSavedZones)
          : this.buildingWatchService.getStudentSavedZones(user.id),
        nextNotificationPreferences !== undefined
          ? Promise.resolve(nextNotificationPreferences)
          : this.notificationPreferencesService.getPreferences(user.id),
      ]);
      return {
        ...(updatedUser ?? user),
        savedZones: resolvedZones,
        notificationPreferences: resolvedPrefs,
      };
    }

    return updatedUser;
  }

  async getSecurityInfo(userId: string) {
    const [userData, loginHistory, activeSessions] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          tokenVersion: true,
          updatedAt: true,
          createdAt: true,
        },
      }),
      this.prisma.loginHistory.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      this.prisma.refreshToken.count({
        where: {
          userId,
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
      }),
    ]);

    return {
      accountCreated: userData?.createdAt,
      lastPasswordChange: userData?.updatedAt,
      activeSessions,
      loginHistory: loginHistory.map((l) => ({
        id: l.id,
        ipAddress: l.ipAddress,
        userAgent: l.userAgent,
        timestamp: l.createdAt,
      })),
    };
  }

  async listDepartments() {
    return this.prisma.department.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: {
            staff: true,
            issues: {
              where: {
                status: {
                  notIn: ['RESOLVED', 'REJECTED'],
                },
              },
            },
          },
        },
      },
    });
  }

  async getShiftHandoff(user: AuthenticatedUser) {
    if (user.role !== 'STAFF') {
      throw new ForbiddenException('Only department staff can access shift handoff.');
    }

    const [openTicketsRaw, teammatesRaw] = await Promise.all([
      this.prisma.issue.findMany({
        where: {
          status: { in: ['ASSIGNED', 'IN_PROGRESS'] },
          OR: [{ assignedStaffId: user.id }, { helpers: { some: { userId: user.id } } }],
        },
        select: {
          id: true,
          title: true,
          category: true,
          status: true,
          priority: true,
          location: true,
          assignedStaffId: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
      }),
      user.departmentId
        ? this.prisma.user.findMany({
            where: {
              role: 'STAFF',
              departmentId: user.departmentId,
              isActive: true,
              id: { not: user.id },
            },
            select: {
              id: true,
              name: true,
              availability: true,
              specialty: true,
              isManager: true,
              assignedIssues: {
                where: { status: { notIn: ['RESOLVED', 'REJECTED'] } },
                select: { id: true },
              },
              helpingIssues: {
                where: {
                  issue: {
                    status: { notIn: ['RESOLVED', 'REJECTED'] },
                  },
                },
                select: { id: true },
              },
            },
            orderBy: { name: 'asc' },
          })
        : Promise.resolve([]),
    ]);

    const openTickets = openTicketsRaw.map(({ assignedStaffId, ...ticket }) => ({
      ...ticket,
      assignmentRole: (assignedStaffId === user.id || assignedStaffId === undefined
        ? 'LEAD'
        : 'HELPER') as 'LEAD' | 'HELPER',
    }));

    const rank = (av: StaffAvailability) =>
      av === 'AVAILABLE' ? 0 : av === 'ON_SITE' ? 1 : 2;

    const teammates = teammatesRaw
      .map((member) => ({
        id: member.id,
        name: member.name,
        availability: (member.availability ?? 'AVAILABLE') as StaffAvailability,
        specialty: member.specialty,
        isManager: Boolean(member.isManager),
        activeCount: member.assignedIssues.length + (member.helpingIssues?.length ?? 0),
      }))
      .sort((a, b) => {
        const diff = rank(a.availability) - rank(b.availability);
        if (diff !== 0) return diff;
        if (a.isManager !== b.isManager) return a.isManager ? 1 : -1;
        if (a.activeCount !== b.activeCount) return a.activeCount - b.activeCount;
        return a.name.localeCompare(b.name);
      });

    return { openTickets, teammates };
  }

  async performShiftHandoff(user: AuthenticatedUser, validated: ShiftHandoffDto, req: Request) {
    if (user.role !== 'STAFF') {
      throw new ForbiddenException('Only department staff can perform shift handoff.');
    }

    const cleanNote = validated.handoffNote?.trim() || null;
    const openTickets = await this.prisma.issue.findMany({
      where: {
        status: { in: ['ASSIGNED', 'IN_PROGRESS'] },
        OR: [{ assignedStaffId: user.id }, { helpers: { some: { userId: user.id } } }],
        ...(validated.issueIds && validated.issueIds.length > 0
          ? { id: { in: validated.issueIds } }
          : {}),
      },
      select: {
        id: true,
        title: true,
        status: true,
        assignedDepartmentId: true,
        assignedStaffId: true,
        helpers: {
          where: { userId: user.id },
          select: { userId: true },
        },
      },
    });

    let targetTeammate: {
      id: string;
      name: string;
      departmentId: string | null;
      isActive: boolean;
      role: string;
    } | null = null;

    if (validated.action === 'TRANSFER') {
      if (validated.targetStaffId === user.id) {
        throw new BadRequestException('Choose a different teammate to transfer tickets to.');
      }

      targetTeammate = await this.prisma.user.findUnique({
        where: { id: validated.targetStaffId! },
        select: {
          id: true,
          name: true,
          departmentId: true,
          isActive: true,
          role: true,
        },
      });

      if (
        !targetTeammate ||
        !targetTeammate.isActive ||
        targetTeammate.role !== 'STAFF' ||
        !user.departmentId ||
        targetTeammate.departmentId !== user.departmentId
      ) {
        throw new BadRequestException('Target teammate must be an active member of your department.');
      }
    }

    const isHelperTicket = (ticket: (typeof openTickets)[number]) =>
      ticket.assignedStaffId !== user.id &&
      Boolean(ticket.helpers?.some((h) => h.userId === user.id));

    const leadTickets = openTickets.filter((ticket) => !isHelperTicket(ticket));
    const helperTickets = openTickets.filter((ticket) => isHelperTicket(ticket));
    const leadTicketIds = leadTickets.map((t) => t.id);
    const helperTicketIds = helperTickets.map((t) => t.id);
    const ticketIds = openTickets.map((t) => t.id);

    const updatedUser = await this.prisma.$transaction(async (tx) => {
      const staff = await tx.user.update({
        where: { id: user.id },
        data: { availability: 'OFF_DUTY' },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          departmentId: true,
          isManager: true,
          availability: true,
          specialty: true,
          department: true,
        },
      });

      if (ticketIds.length > 0) {
        if (validated.action === 'RELEASE') {
          if (leadTicketIds.length > 0) {
            await tx.issue.updateMany({
              where: { id: { in: leadTicketIds } },
              data: { assignedStaffId: null, status: 'ASSIGNED' },
            });
          }
          if (helperTicketIds.length > 0) {
            await tx.issueHelper.deleteMany({
              where: { issueId: { in: helperTicketIds }, userId: user.id },
            });
          }
        } else if (validated.action === 'TRANSFER' && targetTeammate) {
          if (leadTicketIds.length > 0) {
            await tx.issue.updateMany({
              where: { id: { in: leadTicketIds } },
              data: { assignedStaffId: targetTeammate.id, status: 'ASSIGNED' },
            });
            await tx.issueHelper.deleteMany({
              where: { issueId: { in: leadTicketIds }, userId: targetTeammate.id },
            });
          }

          if (helperTicketIds.length > 0) {
            await tx.issueHelper.deleteMany({
              where: { issueId: { in: helperTicketIds }, userId: user.id },
            });
            const helperTransferRows = helperTickets
              .filter((ticket) => ticket.assignedStaffId !== targetTeammate!.id)
              .map((ticket) => ({
                issueId: ticket.id,
                userId: targetTeammate!.id,
              }));
            if (helperTransferRows.length > 0) {
              await tx.issueHelper.createMany({
                data: helperTransferRows,
                skipDuplicates: true,
              });
            }
          }
        }

        if (cleanNote) {
          await tx.comment.createMany({
            data: openTickets.map((ticket) => {
              const helperRole = isHelperTicket(ticket);
              const actionSummary =
                validated.action === 'TRANSFER' && targetTeammate
                  ? helperRole
                    ? `Transferred assisting crew role to ${targetTeammate.name}`
                    : `Transferred to ${targetTeammate.name}`
                  : validated.action === 'RELEASE'
                    ? helperRole
                      ? 'Stepped off assisting crew'
                      : 'Released back to department queue'
                    : 'Clocked off duty (kept assigned)';

              return {
                issueId: ticket.id,
                authorId: user.id,
                isInternal: true,
                content: `[Shift Handoff — ${actionSummary}] ${cleanNote}`,
              };
            }),
          });
        }
      }

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'staff.shift.handoff',
          targetType: 'User',
          targetId: user.id,
          metadata: JSON.parse(
            JSON.stringify({
              handoffAction: validated.action,
              targetStaffId: targetTeammate?.id ?? null,
              targetStaffName: targetTeammate?.name ?? null,
              ticketIds,
              ticketCount: ticketIds.length,
              handoffNote: cleanNote,
            }),
          ),
          ipAddress: getClientIp(req),
          userAgent: getUserAgent(req),
        },
      });

      return staff;
    });

    if (ticketIds.length > 0) {
      const notePreview = cleanNote ? ` Note: "${cleanNote}"` : '';

      if (validated.action === 'TRANSFER' && targetTeammate) {
        await Promise.all(
          openTickets.map((ticket) => {
            const helperRole = isHelperTicket(ticket);
            const message = helperRole
              ? ticket.assignedStaffId === targetTeammate!.id
                ? `Shift handoff from ${user.name || 'Teammate'}: stepped off assisting crew on "${ticket.title}".${notePreview}`
                : `Shift handoff from ${user.name || 'Teammate'}: assisting crew role on "${ticket.title}" transferred to you.${notePreview}`
              : `Shift handoff from ${user.name || 'Teammate'}: "${ticket.title}" transferred to you.${notePreview}`;

            return this.notificationsService
              .createNotification(targetTeammate!.id, message, ticket.id)
              .catch((err) => console.warn('Transfer notification skipped:', err));
          }),
        );
      } else if (user.departmentId) {
        const verb =
          validated.action === 'RELEASE'
            ? `released ${ticketIds.length} open ticket(s) back to the department queue`
            : `clocked off duty while holding ${ticketIds.length} open ticket(s)`;
        await this.notificationsService
          .notifyDepartmentManagers(
            user.departmentId,
            `Shift Handoff: ${user.name || 'Technician'} ${verb}.${notePreview}`,
            openTickets[0]?.id,
          )
          .catch((err) => console.warn('Manager handoff notification skipped:', err));
      }
    }

    return {
      user: updatedUser,
      handedOffCount: ticketIds.length,
      action: validated.action,
      targetStaffName: targetTeammate?.name ?? null,
    };
  }
}
