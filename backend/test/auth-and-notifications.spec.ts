import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createHmac } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { NotificationPreferencesService } from '../src/modules/notifications/notification-preferences.service';
import { AuditService } from '../src/common/services/audit.service';
import {
  PG_NOTIFY_CHANNELS,
  PgPubSubService,
} from '../src/common/services/pg-pubsub.service';
import { IssueDiscoveryService } from '../src/modules/issues/issue-discovery.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { AuthService } from '../src/modules/auth/auth.service';
import { AuthTokenService } from '../src/modules/auth/auth-token.service';
import { PasswordResetService } from '../src/modules/auth/password-reset.service';
import { ChangePasswordSchema, RegisterSchema } from '@smart-campus/shared';
import { BuildingWatchService } from '../src/modules/issues/building-watch.service';
import { getClientIp, getUserAgent } from '../src/common/utils/request-meta';

describe('Auth & Notifications NestJS modules', () => {
  it('suppresses notifications opted out by student preferences', async () => {
    const createMock = jest.fn();
    const moduleRef = await Test.createTestingModule({
      providers: [
        NotificationsService,
        NotificationPreferencesService,
        {
          provide: AuditService,
          useValue: { createAuditLog: jest.fn() },
        },
        {
          provide: PrismaService,
          useValue: {
            user: {
              findUnique: jest.fn().mockResolvedValue({
                notificationPreferences: { verificationReminders: false },
              }),
            },
            notification: {
              create: createMock,
            },
          },
        },
      ],
    }).compile();

    const service = moduleRef.get(NotificationsService);
    const res = await service.createNotification(
      'user-1',
      'Issue marked as fixed',
      'issue-1',
      'VERIFICATION',
    );

    expect(res).toBeNull();
    expect(createMock).not.toHaveBeenCalled();
  });

  it('filters out inactive accounts and respects preferences in notifyAdmins and notifyDepartmentManagers', async () => {
    const findMany = jest.fn().mockResolvedValue([
      { id: 'u-on', notificationPreferences: { issueStatusUpdates: true } },
      { id: 'u-off', notificationPreferences: { issueStatusUpdates: false } },
    ]);
    const createManyAndReturn = jest.fn().mockResolvedValue([]);
    const moduleRef = await Test.createTestingModule({
      providers: [
        NotificationsService,
        NotificationPreferencesService,
        { provide: AuditService, useValue: { createAuditLog: jest.fn() } },
        {
          provide: PrismaService,
          useValue: {
            user: { findMany },
            notification: { createManyAndReturn },
          },
        },
      ],
    }).compile();

    const service = moduleRef.get(NotificationsService);
    await service.notifyAdmins('Admin alert', 'issue-1');
    expect(findMany).toHaveBeenCalledWith({
      where: { role: 'ADMIN', isActive: true },
      select: { id: true, notificationPreferences: true },
    });
    expect(createManyAndReturn).toHaveBeenCalledWith({
      data: [
        {
          userId: 'u-on',
          message: 'Admin alert',
          issueId: 'issue-1',
          category: 'ISSUE_STATUS',
        },
      ],
    });

    createManyAndReturn.mockClear();
    await service.notifyDepartmentManagers('dept-1', 'Manager alert', 'issue-1');
    expect(findMany).toHaveBeenCalledWith({
      where: {
        role: 'STAFF',
        departmentId: 'dept-1',
        isManager: true,
        isActive: true,
      },
      select: { id: true, notificationPreferences: true },
    });
    expect(createManyAndReturn).toHaveBeenCalledWith({
      data: [
        {
          userId: 'u-on',
          message: 'Manager alert',
          issueId: 'issue-1',
          category: 'ISSUE_STATUS',
        },
      ],
    });
  });

  it('reads hasPassword directly from User column instead of scanning AuditLog', async () => {
    const findUnique = jest.fn().mockResolvedValue({ hasPassword: false });
    const auditFindMany = jest.fn();
    const resetService = new PasswordResetService({
      user: { findUnique },
      auditLog: { findMany: auditFindMany },
    } as never);

    await expect(resetService.hasUserConfiguredPassword('google-user-1')).resolves.toBe(false);
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 'google-user-1' },
      select: { hasPassword: true },
    });
    expect(auditFindMany).not.toHaveBeenCalled();
  });

  it('fans out cross-instance notifications and typing events via PgPubSubService while ignoring self-origin', () => {
    const pubSub = new PgPubSubService();
    const notifications = new NotificationsService(
      {} as PrismaService,
      {} as NotificationPreferencesService,
      {} as AuditService,
      pubSub,
    );
    const discovery = new IssueDiscoveryService(
      {} as PrismaService,
      {} as never,
      undefined,
      pubSub,
    );

    notifications.onModuleInit();
    discovery.onModuleInit();

    const received: unknown[] = [];
    const sub = notifications.stream$.subscribe((item) => received.push(item));

    try {
      // Self-origin message is ignored (already emitted locally)
      pubSub.handleRawNotification(
        PG_NOTIFY_CHANNELS.NOTIFICATIONS,
        JSON.stringify({
          originId: pubSub.instanceId,
          data: {
            id: 'n-self',
            userId: 'u1',
            message: 'Self echo',
            read: false,
            createdAt: new Date().toISOString(),
          },
        }),
      );
      expect(received).toHaveLength(0);

      // Remote peer message is forwarded to local stream$
      pubSub.handleRawNotification(
        PG_NOTIFY_CHANNELS.NOTIFICATIONS,
        JSON.stringify({
          originId: 'remote-instance-2',
          data: {
            id: 'n-remote',
            userId: 'u1',
            message: 'From peer instance',
            read: false,
            createdAt: new Date().toISOString(),
          },
        }),
      );
      expect(received).toHaveLength(1);
      expect(received[0]).toMatchObject({ id: 'n-remote', message: 'From peer instance' });

      // Remote typing event updates local typing store cleanly without crashing on invalid JSON
      pubSub.handleRawNotification(PG_NOTIFY_CHANNELS.TYPING, '{bad-json');
      pubSub.handleRawNotification(
        PG_NOTIFY_CHANNELS.TYPING,
        JSON.stringify({
          originId: 'remote-instance-2',
          data: {
            issueId: 'iss-1',
            userId: 'u2',
            entry: {
              userId: 'u2',
              userName: 'Bob Tech',
              isInternal: false,
              expiresAt: Date.now() + 5_000,
            },
          },
        }),
      );
    } finally {
      sub.unsubscribe();
      notifications.onModuleDestroy();
      discovery.onModuleDestroy();
    }
  });

  it('rejects login when user does not exist', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: {
            user: {
              findFirst: jest.fn().mockResolvedValue(null),
            },
          },
        },
        {
          provide: AuthTokenService,
          useValue: {
            normalizeEmail: (e: string) => e.trim().toLowerCase(),
          },
        },
        { provide: PasswordResetService, useValue: {} },
        { provide: BuildingWatchService, useValue: {} },
        { provide: NotificationPreferencesService, useValue: {} },
        { provide: NotificationsService, useValue: {} },
      ],
    }).compile();

    const authService = moduleRef.get(AuthService);
    await expect(
      authService.login(
        { email: 'nobody@campus.edu', password: 'secret' },
        { headers: {}, ip: '127.0.0.1' } as any,
        {} as any,
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('blocks Host/X-Forwarded-Host poisoning and prod local resetPath exposure in forgotPassword', async () => {
    const prevEnv = process.env.NODE_ENV;
    const prevAppUrl = process.env.NEXT_PUBLIC_APP_URL;
    const prevCors = process.env.CORS_ORIGINS;
    const prevResend = process.env.RESEND_API_KEY;
    const prevWebhook = process.env.PASSWORD_RESET_WEBHOOK_URL;

    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.CORS_ORIGINS;
    delete process.env.RESEND_API_KEY;
    delete process.env.PASSWORD_RESET_WEBHOOK_URL;
    process.env.NODE_ENV = 'test';

    try {
      const dispatchPasswordResetEmail = jest.fn().mockResolvedValue('local');
      const recordPasswordLifecycleEvent = jest.fn().mockResolvedValue(undefined);
      const userRecord = {
        id: 'stu-1',
        email: 'student@amu.edu.et',
        name: 'Student',
        password: 'hashed-password',
        tokenVersion: 0,
        isActive: true,
      };
      const findFirst = jest.fn().mockResolvedValue(userRecord);

      const moduleRef = await Test.createTestingModule({
        providers: [
          AuthService,
          { provide: PrismaService, useValue: { user: { findFirst } } },
          {
            provide: AuthTokenService,
            useValue: { normalizeEmail: (e: string) => e.trim().toLowerCase() },
          },
          {
            provide: PasswordResetService,
            useValue: {
              createPasswordResetToken: jest.fn().mockReturnValue('tok-123'),
              dispatchPasswordResetEmail,
              recordPasswordLifecycleEvent,
              isEmailDeliveryConfigured: jest.fn(
                () => Boolean(process.env.RESEND_API_KEY || process.env.PASSWORD_RESET_WEBHOOK_URL),
              ),
            },
          },
          { provide: BuildingWatchService, useValue: {} },
          { provide: NotificationPreferencesService, useValue: {} },
          { provide: NotificationsService, useValue: {} },
        ],
      }).compile();

      const authService = moduleRef.get(AuthService);

      // Spoofed X-Forwarded-Host / Host must NOT poison resetUrl
      const spoofedReq = {
        headers: {
          'x-forwarded-host': 'evil.attacker.com',
          'x-forwarded-proto': 'https',
          host: 'evil.attacker.com',
        },
        protocol: 'https',
        get: () => 'evil.attacker.com',
      } as any;

      const devRes = await authService.forgotPassword(
        { email: 'student@amu.edu.et' },
        spoofedReq,
      );
      expect(dispatchPasswordResetEmail).toHaveBeenCalledWith({
        email: 'student@amu.edu.et',
        name: 'Student',
        resetUrl: 'http://localhost:3000/reset-password?token=tok-123',
      });
      // Non-local / unauthenticated response must not include delivery enumeration field
      expect(devRes).toEqual({
        ok: true,
        message:
          'If an active account matches that email, password reset instructions have been sent.',
      });

      // Production without email/webhook configured fails closed (503) before user lookup
      process.env.NODE_ENV = 'production';
      process.env.CORS_ORIGINS = 'https://smartcampus.edu';
      await expect(
        authService.forgotPassword({ email: 'student@amu.edu.et' }, spoofedReq),
      ).rejects.toThrow(ServiceUnavailableException);

      // Production with email configured uses allowlisted CORS origin, never spoofed host, and omits resetPath/delivery
      process.env.RESEND_API_KEY = 're_test_123';
      dispatchPasswordResetEmail.mockResolvedValueOnce('email');
      const prodRes = await authService.forgotPassword(
        { email: 'student@amu.edu.et' },
        spoofedReq,
      );
      expect(dispatchPasswordResetEmail).toHaveBeenLastCalledWith({
        email: 'student@amu.edu.et',
        name: 'Student',
        resetUrl: 'https://smartcampus.edu/reset-password?token=tok-123',
      });
      expect(prodRes).toEqual({
        ok: true,
        message:
          'If an active account matches that email, password reset instructions have been sent.',
      });
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevAppUrl === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
      else process.env.NEXT_PUBLIC_APP_URL = prevAppUrl;
      if (prevCors === undefined) delete process.env.CORS_ORIGINS;
      else process.env.CORS_ORIGINS = prevCors;
      if (prevResend === undefined) delete process.env.RESEND_API_KEY;
      else process.env.RESEND_API_KEY = prevResend;
      if (prevWebhook === undefined) delete process.env.PASSWORD_RESET_WEBHOOK_URL;
      else process.env.PASSWORD_RESET_WEBHOOK_URL = prevWebhook;
    }
  });

  it('performs atomic refresh rotation without exposing raw tokens in JSON and revokes on race/reuse', async () => {
    const userRecord = {
      id: 'stu-1',
      email: 'student@amu.edu.et',
      name: 'Student',
      role: 'STUDENT',
      departmentId: null,
      isManager: false,
      isActive: true,
      tokenVersion: 0,
    };

    const txRefreshFindUnique = jest.fn();
    const txRefreshUpdateMany = jest.fn();
    const txRefreshUpdate = jest.fn().mockResolvedValue({});
    const txUserUpdate = jest.fn().mockResolvedValue({});
    const prismaMock = {
      $transaction: jest.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          refreshToken: {
            findUnique: txRefreshFindUnique,
            updateMany: txRefreshUpdateMany,
            update: txRefreshUpdate,
          },
          user: { update: txUserUpdate },
        }),
      ),
    };

    const setAuthCookies = jest.fn();
    const clearAuthCookies = jest.fn();
    const generateTokenPair = jest.fn().mockResolvedValue({
      accessToken: 'new-access-jwt',
      refreshToken: 'new-refresh-opaque',
      refreshTokenId: 'rt-2',
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaMock },
        {
          provide: AuthTokenService,
          useValue: {
            hashRefreshToken: jest.fn().mockReturnValue('hashed-rt-1'),
            generateTokenPair,
            setAuthCookies,
            clearAuthCookies,
            serializeAuthUser: (u: typeof userRecord) => ({
              id: u.id,
              email: u.email,
              name: u.name,
              role: u.role,
              departmentId: u.departmentId,
              isManager: u.isManager,
            }),
          },
        },
        { provide: PasswordResetService, useValue: {} },
        { provide: BuildingWatchService, useValue: {} },
        { provide: NotificationPreferencesService, useValue: {} },
        { provide: NotificationsService, useValue: {} },
      ],
    }).compile();

    const authService = moduleRef.get(AuthService);
    const req = {
      headers: {},
      cookies: { sc_refresh_token: 'raw-rt-1' },
      ip: '127.0.0.1',
    } as any;
    const res = {} as any;

    // 1) Happy path: atomic claim succeeds, returns ONLY { user }, sets cookies
    txRefreshFindUnique.mockResolvedValueOnce({
      id: 'rt-1',
      userId: 'stu-1',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      user: userRecord,
    });
    txRefreshUpdateMany.mockResolvedValueOnce({ count: 1 });

    const okResult = await authService.refresh({}, req, res);
    expect(okResult).toEqual({
      user: {
        id: 'stu-1',
        email: 'student@amu.edu.et',
        name: 'Student',
        role: 'STUDENT',
        departmentId: null,
        isManager: false,
      },
    });
    expect(okResult).not.toHaveProperty('accessToken');
    expect(okResult).not.toHaveProperty('refreshToken');
    expect(setAuthCookies).toHaveBeenCalledTimes(1);

    // 2) Concurrent race condition (claimed.count === 0): revokes all sessions & increments tokenVersion
    txRefreshFindUnique.mockResolvedValueOnce({
      id: 'rt-1',
      userId: 'stu-1',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      user: userRecord,
    });
    txRefreshUpdateMany
      .mockResolvedValueOnce({ count: 0 }) // lost race on claim
      .mockResolvedValueOnce({ count: 2 }); // revoke all active tokens

    await expect(authService.refresh({}, req, res)).rejects.toThrow(UnauthorizedException);
    expect(txUserUpdate).toHaveBeenCalledWith({
      where: { id: 'stu-1' },
      data: { tokenVersion: { increment: 1 } },
    });
    expect(clearAuthCookies).toHaveBeenCalled();
    expect(generateTokenPair).toHaveBeenCalledTimes(1);
  });

  it('preserves loginHistory and audits when logoutAllDevices revokes sessions', async () => {
    const userUpdate = jest.fn().mockResolvedValue({});
    const loginHistoryDeleteMany = jest.fn();
    const createAuditLog = jest.fn().mockResolvedValue({});
    const clearAuthCookies = jest.fn();

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: {
            user: { update: userUpdate },
            loginHistory: { deleteMany: loginHistoryDeleteMany },
          },
        },
        {
          provide: AuthTokenService,
          useValue: { clearAuthCookies },
        },
        { provide: PasswordResetService, useValue: {} },
        { provide: BuildingWatchService, useValue: {} },
        { provide: NotificationPreferencesService, useValue: {} },
        { provide: NotificationsService, useValue: {} },
        { provide: AuditService, useValue: { createAuditLog } },
      ],
    }).compile();

    const authService = moduleRef.get(AuthService);
    const result = await authService.logoutAllDevices(
      {
        id: 'stu-1',
        email: 'student@amu.edu.et',
        name: 'Student',
        role: 'STUDENT',
      },
      { headers: {}, ip: '127.0.0.1' } as any,
      {} as any,
    );

    expect(result).toEqual({ success: true });
    expect(userUpdate).toHaveBeenCalled();
    expect(loginHistoryDeleteMany).not.toHaveBeenCalled();
    expect(createAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'auth.logout_all_devices',
        targetType: 'User',
        targetId: 'stu-1',
      }),
    );
    expect(clearAuthCookies).toHaveBeenCalled();
  });

  it('enforces distinct high-entropy REFRESH_TOKEN_SECRET in production and domain-separates dev keys', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevJwt = process.env.JWT_SECRET;
    const prevRefresh = process.env.REFRESH_TOKEN_SECRET;

    try {
      const tokenService = new AuthTokenService({} as any);

      // Non-production derives a domain-separated key instead of raw JWT_SECRET
      process.env.NODE_ENV = 'test';
      process.env.JWT_SECRET = 'dev-jwt-secret-value';
      delete process.env.REFRESH_TOKEN_SECRET;
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      const devHash = tokenService.hashRefreshToken('sample-token');
      const rawJwtHmac = createHmac('sha256', 'dev-jwt-secret-value')
        .update('sample-token')
        .digest('hex');
      expect(devHash).not.toBe(rawJwtHmac);
      warnSpy.mockRestore();

      // Production rejects missing, weak, or identical REFRESH_TOKEN_SECRET
      process.env.NODE_ENV = 'production';
      process.env.JWT_SECRET = 'a'.repeat(32);
      delete process.env.REFRESH_TOKEN_SECRET;
      expect(() => tokenService.onModuleInit()).toThrow(
        'REFRESH_TOKEN_SECRET must be configured in production.',
      );

      process.env.REFRESH_TOKEN_SECRET = 'short-secret';
      expect(() => tokenService.onModuleInit()).toThrow(
        'REFRESH_TOKEN_SECRET must be at least 32 characters in production.',
      );

      process.env.REFRESH_TOKEN_SECRET = 'a'.repeat(32);
      expect(() => tokenService.onModuleInit()).toThrow(
        'REFRESH_TOKEN_SECRET must be distinct from JWT_SECRET in production.',
      );

      process.env.REFRESH_TOKEN_SECRET = 'b'.repeat(32);
      expect(() => tokenService.onModuleInit()).not.toThrow();
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevJwt === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevJwt;
      if (prevRefresh === undefined) delete process.env.REFRESH_TOKEN_SECRET;
      else process.env.REFRESH_TOKEN_SECRET = prevRefresh;
    }
  });

  it('pins HS256 and domain-separates PasswordResetService tokens', async () => {
    const prevJwt = process.env.JWT_SECRET;
    process.env.JWT_SECRET = 'test-jwt-secret-for-reset-123456';

    try {
      const resetService = new PasswordResetService({
        user: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'stu-1',
            email: 'student@amu.edu.et',
            password: 'bcrypt-hash-value',
            tokenVersion: 0,
            isActive: true,
          }),
        },
      } as any);

      const validToken = resetService.createPasswordResetToken({
        id: 'stu-1',
        email: 'student@amu.edu.et',
        password: 'bcrypt-hash-value',
        tokenVersion: 0,
      });

      const verified = await resetService.verifyPasswordResetToken(validToken);
      expect(verified).toEqual({
        id: 'stu-1',
        email: 'student@amu.edu.et',
        tokenVersion: 0,
      });

      // Raw JWT_SECRET:passwordHash token must not verify because base secret is domain-separated
      const coupledToken = jwt.sign(
        {
          sub: 'stu-1',
          email: 'student@amu.edu.et',
          purpose: 'password-reset',
          tokenVersion: 0,
        },
        `${process.env.JWT_SECRET}:bcrypt-hash-value`,
        { algorithm: 'HS256', expiresIn: '15m' },
      );
      expect(await resetService.verifyPasswordResetToken(coupledToken)).toBeNull();
    } finally {
      if (prevJwt === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevJwt;
    }
  });

  it('derives client IP from req.ip/socket without trusting spoofed forwarding headers and bounds User-Agent', () => {
    const reqWithSpoofedHeaders = {
      ip: '198.51.100.24',
      headers: {
        'x-forwarded-for': '203.0.113.9, 198.51.100.24',
        'x-real-ip': '203.0.113.10',
        'user-agent': 'Agent/' + 'x'.repeat(700),
      },
      socket: { remoteAddress: '10.0.0.5' },
    } as never;

    expect(getClientIp(reqWithSpoofedHeaders)).toBe('198.51.100.24');
    expect(getUserAgent(reqWithSpoofedHeaders)?.length).toBe(512);

    const reqSocketFallback = {
      ip: undefined,
      headers: { 'x-forwarded-for': '203.0.113.99' },
      socket: { remoteAddress: '10.0.0.8' },
    } as never;
    expect(getClientIp(reqSocketFallback)).toBe('10.0.0.8');
  });

  it('rejects privilege fields and >72-byte passwords in RegisterSchema and ChangePasswordSchema', () => {
    const privilegeInjected = RegisterSchema.safeParse({
      name: 'Alice Student',
      email: 'alice@amu.edu.et',
      password: 'Password123',
      role: 'ADMIN',
      isManager: true,
      departmentId: 'dept-1',
    });
    expect(privilegeInjected.success).toBe(false);

    const overBcryptByteLimit = RegisterSchema.safeParse({
      name: 'Alice Student',
      email: 'alice@amu.edu.et',
      password: 'é'.repeat(37), // 74 UTF-8 bytes (> 72 bcrypt limit)
    });
    expect(overBcryptByteLimit.success).toBe(false);

    const validChange = ChangePasswordSchema.safeParse({
      currentPassword: 'OldPassword123',
      newPassword: 'NewPassword123',
    });
    expect(validChange.success).toBe(true);

    const oversizedChange = ChangePasswordSchema.safeParse({
      currentPassword: 'OldPassword123',
      newPassword: 'a'.repeat(73),
    });
    expect(oversizedChange.success).toBe(false);

    const extraFieldChange = ChangePasswordSchema.safeParse({
      currentPassword: 'OldPassword123',
      newPassword: 'NewPassword123',
      role: 'ADMIN',
    });
    expect(extraFieldChange.success).toBe(false);
  });

  it('fetches Building Watch data per saved zone so one busy building cannot truncate another', async () => {
    const issueFindMany = jest.fn().mockImplementation(async (args: { where?: { status?: unknown; location?: unknown; OR?: unknown }; distinct?: string[] }) => {
      if (args.distinct) return [];
      const whereJson = JSON.stringify(args.where ?? {});
      if (args.where?.status === 'RESOLVED') {
        if (whereJson.toLowerCase().includes('dormitory block a')) {
          return [
            {
              id: 'fix-a1',
              title: 'Fixed pipe in Dorm A',
              category: 'WATER',
              location: 'Dormitory Block A - Room 101',
              updatedAt: new Date('2026-12-20T10:00:00.000Z'),
              rating: 5,
              afterImageUrl: null,
            },
          ];
        }
        if (whereJson.toLowerCase().includes('main library')) {
          return [
            {
              id: 'fix-lib1',
              title: 'Fixed light in Main Library',
              category: 'ELECTRICITY',
              location: 'Main Library - Floor 2',
              updatedAt: new Date('2026-12-19T10:00:00.000Z'),
              rating: 4,
              afterImageUrl: null,
            },
          ];
        }
        return [];
      }
      return [];
    });

    const advisoryFindMany = jest.fn().mockImplementation(async (args: { where?: unknown }) => {
      const whereJson = JSON.stringify(args.where ?? {});
      if (whereJson.toLowerCase().includes('main library')) {
        return [
          {
            id: 'adv-lib',
            title: 'Main Library AC maintenance',
            message: 'AC inspection on Floor 2 in Main Library',
            severity: 'MAINTENANCE',
            audience: 'ALL',
            departmentId: null,
            pinBanner: true,
            isActive: true,
            expiresAt: null,
            createdAt: new Date('2026-12-20T09:00:00.000Z'),
          },
        ];
      }
      return [];
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BuildingWatchService,
        {
          provide: PrismaService,
          useValue: {
            campusAsset: { findMany: jest.fn().mockResolvedValue([]) },
            issue: { findMany: issueFindMany },
            preventiveSchedule: { findMany: jest.fn().mockResolvedValue([]) },
            campusAdvisory: { findMany: advisoryFindMany },
          },
        },
      ],
    }).compile();

    const service = moduleRef.get(BuildingWatchService);
    const result = await service.getStudentBuildingWatch(
      {
        id: 'stu-watch',
        email: 'stu@amu.edu.et',
        name: 'Watcher',
        role: 'STUDENT',
      },
      ['Dormitory Block A', 'Main Library'],
    );

    expect(result.buildings).toHaveLength(2);
    expect(result.buildings[0].zone).toBe('Dormitory Block A');
    expect(result.buildings[0].verifiedFixes.map((f) => f.id)).toEqual(['fix-a1']);
    expect(result.buildings[1].zone).toBe('Main Library');
    expect(result.buildings[1].verifiedFixes.map((f) => f.id)).toEqual(['fix-lib1']);
    expect(result.buildings[1].advisories.map((a) => a.id)).toEqual(['adv-lib']);
    expect(result.highlightedAdvisories).toHaveLength(1);
    expect(result.highlightedAdvisories[0].matchedZones).toEqual(['Main Library']);
    expect(advisoryFindMany).toHaveBeenCalledTimes(2);
  });

  it('emits proactive BUILDING_WATCH notifications respecting aliases, reporter exclusion, and preferences', async () => {
    const createManyAndReturn = jest.fn().mockImplementation(async (args: { data: Array<{ userId: string; category: string; message: string; issueId?: string }> }) =>
      args.data.map((item, idx) => ({
        id: `n-${idx}`,
        ...item,
        read: false,
        createdAt: new Date(),
      })),
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        NotificationsService,
        {
          provide: PrismaService,
          useValue: {
            user: {
              findMany: jest.fn().mockResolvedValue([
                {
                  id: 'stu-alias',
                  savedZones: ['Dorm A'],
                  notificationPreferences: { buildingWatchAlerts: true },
                },
                {
                  id: 'stu-muted',
                  savedZones: ['Dormitory Block A'],
                  notificationPreferences: { buildingWatchAlerts: false },
                },
                {
                  id: 'stu-other',
                  savedZones: ['Main Library'],
                  notificationPreferences: null,
                },
              ]),
            },
            notification: { createManyAndReturn },
          },
        },
        { provide: NotificationPreferencesService, useClass: NotificationPreferencesService },
        { provide: AuditService, useValue: { createAuditLog: jest.fn() } },
      ],
    }).compile();

    const service = moduleRef.get(NotificationsService);
    const created = await service.notifyBuildingWatchers(
      'Dormitory Block A - Room 204',
      'New issue reported in a building you watch',
      'issue-99',
      'stu-reporter',
    );

    expect(created).toHaveLength(1);
    expect(createManyAndReturn).toHaveBeenCalledWith({
      data: [
        {
          userId: 'stu-alias',
          message: 'New issue reported in a building you watch',
          issueId: 'issue-99',
          category: 'BUILDING_WATCH',
        },
      ],
    });
  });

  it('batches broadcastAnnouncement inserts, emits one broadcast event, and uses gt/keyset cursor in findMissedSince', async () => {
    const createMany = jest.fn().mockImplementation(async (args: { data: unknown[] }) => ({
      count: args.data.length,
    }));
    const notificationFindMany = jest.fn().mockResolvedValue([]);
    const pubSubPublish = jest.fn().mockReturnValue(true);

    const moduleRef = await Test.createTestingModule({
      providers: [
        NotificationsService,
        NotificationPreferencesService,
        { provide: AuditService, useValue: { createAuditLog: jest.fn() } },
        {
          provide: PgPubSubService,
          useValue: {
            subscribe: jest.fn(() => () => undefined),
            publish: pubSubPublish,
          },
        },
        {
          provide: PrismaService,
          useValue: {
            user: {
              findMany: jest.fn().mockResolvedValue(
                Array.from({ length: 505 }, (_, i) => ({
                  id: `u-${i}`,
                  notificationPreferences: null,
                })),
              ),
            },
            notification: {
              createMany,
              findMany: notificationFindMany,
            },
            campusAdvisory: {
              create: jest.fn().mockResolvedValue({ id: 'adv-b1' }),
            },
          },
        },
      ],
    }).compile();

    const service = moduleRef.get(NotificationsService);
    const individualEvents: unknown[] = [];
    const broadcastEvents: unknown[] = [];
    const s1 = service.stream$.subscribe((e) => individualEvents.push(e));
    const s2 = service.broadcast$.subscribe((e) => broadcastEvents.push(e));

    try {
      const result = await service.broadcastAnnouncement(
        { id: 'admin-1', email: 'admin@amu.edu.et', name: 'Admin', role: 'ADMIN' },
        'Campus-wide notice',
        {} as never,
      );

      expect(result).toEqual({ count: 505, advisoryId: 'adv-b1' });
      expect(createMany).toHaveBeenCalledTimes(2);
      expect(individualEvents).toHaveLength(0);
      expect(broadcastEvents).toHaveLength(1);
      expect(pubSubPublish).toHaveBeenCalledTimes(1);
      expect(pubSubPublish).toHaveBeenCalledWith(
        PG_NOTIFY_CHANNELS.NOTIFICATIONS,
        expect.objectContaining({
          kind: 'broadcast',
          category: 'ANNOUNCEMENT',
          recipientCount: 505,
        }),
      );

      const cursor = new Date('2026-12-21T00:00:00.000Z');
      await service.findMissedSince('u-1', cursor);
      expect(notificationFindMany).toHaveBeenCalledWith({
        where: { userId: 'u-1', createdAt: { gt: cursor } },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        take: 50,
      });

      await service.findMissedSince('u-1', cursor, 'n-10');
      expect(notificationFindMany).toHaveBeenCalledWith({
        where: {
          userId: 'u-1',
          OR: [
            { createdAt: { gt: cursor } },
            { createdAt: cursor, id: { gt: 'n-10' } },
          ],
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        take: 50,
      });
    } finally {
      s1.unsubscribe();
      s2.unsubscribe();
    }
  });
});
