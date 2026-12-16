import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { NotificationPreferencesService } from '../src/modules/notifications/notification-preferences.service';
import { AuditService } from '../src/common/services/audit.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { AuthService } from '../src/modules/auth/auth.service';
import { AuthTokenService } from '../src/modules/auth/auth-token.service';
import { PasswordResetService } from '../src/modules/auth/password-reset.service';
import { BuildingWatchService } from '../src/modules/issues/building-watch.service';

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
            auditLog: {
              findFirst: jest.fn().mockResolvedValue({
                metadata: { verificationReminders: false },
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
      'Verification Reminder: Issue marked as fixed',
      'issue-1',
    );

    expect(res).toBeNull();
    expect(createMock).not.toHaveBeenCalled();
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
});
