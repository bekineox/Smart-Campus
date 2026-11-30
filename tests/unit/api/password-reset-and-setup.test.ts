import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  clearAuthCookies: vi.fn(),
  userFindFirst: vi.fn(),
  userFindUnique: vi.fn(),
  userUpdate: vi.fn(),
  auditLogFindMany: vi.fn(),
  auditLogCreate: vi.fn(),
  isRateLimited: vi.fn().mockReturnValue(false),
  bcryptHash: vi.fn(),
  bcryptCompare: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
  getClientIp: vi.fn().mockReturnValue('127.0.0.1'),
  clearAuthCookies: mocks.clearAuthCookies,
}));

vi.mock('@/lib/rate-limit', () => ({
  RateLimiter: vi.fn().mockImplementation(() => ({
    isRateLimited: mocks.isRateLimited,
  })),
}));

vi.mock('bcrypt', () => ({
  default: {
    hash: mocks.bcryptHash,
    compare: mocks.bcryptCompare,
  },
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findFirst: mocks.userFindFirst,
      findUnique: mocks.userFindUnique,
      update: mocks.userUpdate,
    },
    auditLog: {
      findMany: mocks.auditLogFindMany,
      create: mocks.auditLogCreate,
    },
  },
}));

import {
  createPasswordResetToken,
  hasUserConfiguredPassword,
  verifyPasswordResetToken,
} from '@/lib/password-reset';
import { POST as forgotPasswordPost } from '@/app/api/auth/forgot-password/route';
import { POST as resetPasswordPost } from '@/app/api/auth/reset-password/route';
import { POST as changePasswordPost } from '@/app/api/auth/change-password/route';

describe('Password reset & Google OAuth password setup', () => {
  const originalJwtSecret = process.env.JWT_SECRET;
  const originalWebhookUrl = process.env.PASSWORD_RESET_WEBHOOK_URL;
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isRateLimited.mockReturnValue(false);
    process.env.JWT_SECRET = 'unit-test-jwt-secret-key';
    delete process.env.PASSWORD_RESET_WEBHOOK_URL;
    mocks.getAuthUser.mockResolvedValue(null);
    mocks.bcryptHash.mockResolvedValue('new-bcrypt-hash');
    mocks.bcryptCompare.mockResolvedValue(true);
    mocks.auditLogCreate.mockResolvedValue({});
  });

  afterEach(() => {
    if (originalJwtSecret !== undefined) process.env.JWT_SECRET = originalJwtSecret;
    else delete process.env.JWT_SECRET;
    if (originalWebhookUrl !== undefined) process.env.PASSWORD_RESET_WEBHOOK_URL = originalWebhookUrl;
    else delete process.env.PASSWORD_RESET_WEBHOOK_URL;
    global.fetch = originalFetch;
  });

  it('detects whether a Google OAuth user has configured a password yet', async () => {
    mocks.auditLogFindMany.mockResolvedValueOnce([{ action: 'auth.google.account_created' }]);
    expect(await hasUserConfiguredPassword('stu-google')).toBe(false);

    mocks.auditLogFindMany.mockResolvedValueOnce([
      { action: 'auth.password_set' },
      { action: 'auth.google.account_created' },
    ]);
    expect(await hasUserConfiguredPassword('stu-google')).toBe(true);

    mocks.auditLogFindMany.mockResolvedValueOnce([]);
    expect(await hasUserConfiguredPassword('stu-email')).toBe(true);
  });

  it('creates single-use reset tokens that invalidate as soon as password hash or tokenVersion changes', async () => {
    const userState = {
      id: 'stu-1',
      email: 'alice@campus.edu',
      password: 'hash-v1',
      tokenVersion: 0,
      isActive: true,
    };

    const token = createPasswordResetToken(userState);

    mocks.userFindUnique.mockResolvedValueOnce(userState);
    const verified = await verifyPasswordResetToken(token);
    expect(verified).toEqual({
      id: 'stu-1',
      email: 'alice@campus.edu',
      tokenVersion: 0,
    });

    // Once password changes, old reset token is immediately rejected
    mocks.userFindUnique.mockResolvedValueOnce({
      ...userState,
      password: 'hash-v2',
      tokenVersion: 1,
    });
    expect(await verifyPasswordResetToken(token)).toBeNull();
  });

  it('returns generic 200 on forgot-password for unknown accounts and dispatches reset webhook without leaking token', async () => {
    mocks.userFindFirst.mockResolvedValueOnce(null);
    const missingRes = await forgotPasswordPost(
      new Request('http://localhost/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'missing@campus.edu' }),
      })
    );
    expect(missingRes.status).toBe(200);

    process.env.PASSWORD_RESET_WEBHOOK_URL = 'https://mailer.example.test/reset';
    const webhookFetch = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    global.fetch = webhookFetch as unknown as typeof fetch;

    mocks.userFindFirst.mockResolvedValueOnce({
      id: 'stu-1',
      email: 'alice@campus.edu',
      name: 'Alice',
      password: 'hash-v1',
      tokenVersion: 0,
      isActive: true,
    });

    const okRes = await forgotPasswordPost(
      new Request('http://localhost/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'alice@campus.edu' }),
      })
    );
    expect(okRes.status).toBe(200);
    const okJson = await okRes.json();
    expect(okJson.resetPath).toBeUndefined();
    expect(webhookFetch).toHaveBeenCalledWith(
      'https://mailer.example.test/reset',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('resets password via valid token, revokes refresh tokens, and logs auth.password_reset', async () => {
    const userState = {
      id: 'stu-1',
      email: 'alice@campus.edu',
      password: 'hash-v1',
      tokenVersion: 2,
      isActive: true,
    };
    const token = createPasswordResetToken(userState);
    mocks.userFindUnique.mockResolvedValueOnce(userState);
    mocks.userUpdate.mockResolvedValueOnce({});

    const res = await resetPasswordPost(
      new Request('http://localhost/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: 'StrongNewPassword123' }),
      })
    );

    expect(res.status).toBe(200);
    expect(mocks.userUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'stu-1' },
        data: expect.objectContaining({
          password: 'new-bcrypt-hash',
          tokenVersion: { increment: 1 },
        }),
      })
    );
    expect(mocks.auditLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'auth.password_reset',
          targetId: 'stu-1',
        }),
      })
    );
    expect(mocks.clearAuthCookies).toHaveBeenCalledTimes(1);
  });

  it('allows Google OAuth students without a configured password to set an initial password without currentPassword', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'stu-google', role: 'STUDENT', email: 'g@campus.edu' });
    mocks.userFindUnique.mockResolvedValue({
      id: 'stu-google',
      password: 'random-oauth-placeholder-hash',
      tokenVersion: 0,
    });
    mocks.auditLogFindMany.mockResolvedValueOnce([{ action: 'auth.google.account_created' }]);
    mocks.userUpdate.mockResolvedValueOnce({});

    const res = await changePasswordPost(
      new Request('http://localhost/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: 'MyNewPassword123' }),
      })
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ success: true, mode: 'set' });
    expect(mocks.bcryptCompare).not.toHaveBeenCalled();
    expect(mocks.auditLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'auth.password_set',
          targetId: 'stu-google',
        }),
      })
    );
  });

  it('still requires currentPassword on change-password when user already has a configured password', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'stu-email', role: 'STUDENT', email: 'e@campus.edu' });
    mocks.userFindUnique.mockResolvedValue({
      id: 'stu-email',
      password: 'real-password-hash',
      tokenVersion: 0,
    });
    mocks.auditLogFindMany.mockResolvedValueOnce([]);

    const missingCurrentRes = await changePasswordPost(
      new Request('http://localhost/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: 'AttemptBypassPassword' }),
      })
    );
    expect(missingCurrentRes.status).toBe(400);
    expect(mocks.userUpdate).not.toHaveBeenCalled();
  });
});
