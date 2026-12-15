import { UnauthorizedException } from '@nestjs/common';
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
});
