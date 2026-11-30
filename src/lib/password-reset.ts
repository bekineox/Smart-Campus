import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';
import { getClientIp } from '@/lib/auth';

const RESET_TOKEN_TTL_SECONDS = 15 * 60;

export type PasswordLifecycleAction =
  | 'auth.google.account_created'
  | 'auth.password_set'
  | 'auth.password_changed'
  | 'auth.password_reset'
  | 'auth.password_reset_requested';

interface PasswordResetJwtPayload {
  sub: string;
  email: string;
  purpose: 'password-reset';
  tokenVersion: number;
}

function getResetBaseSecret(): string {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be configured.');
  }
  return process.env.JWT_SECRET;
}

/**
 * Derive a signing key bound to the user's current password hash so any
 * password change or completed reset immediately invalidates older reset links.
 */
function getPasswordResetSecret(currentPasswordHash: string): string {
  return `${getResetBaseSecret()}:${currentPasswordHash}`;
}

export function createPasswordResetToken(user: {
  id: string;
  email: string;
  password: string;
  tokenVersion?: number | null;
}): string {
  const payload: PasswordResetJwtPayload = {
    sub: user.id,
    email: user.email,
    purpose: 'password-reset',
    tokenVersion: user.tokenVersion ?? 0,
  };

  return jwt.sign(payload, getPasswordResetSecret(user.password), {
    expiresIn: RESET_TOKEN_TTL_SECONDS,
  });
}

export async function verifyPasswordResetToken(token: string): Promise<{
  id: string;
  email: string;
  tokenVersion: number;
} | null> {
  try {
    const unverified = jwt.decode(token) as Partial<PasswordResetJwtPayload> | null;
    if (!unverified || typeof unverified.sub !== 'string' || unverified.purpose !== 'password-reset') {
      return null;
    }

    const user = await prisma.user.findUnique({
      where: { id: unverified.sub },
      select: {
        id: true,
        email: true,
        password: true,
        tokenVersion: true,
        isActive: true,
      },
    });

    if (!user || user.isActive === false) {
      return null;
    }

    const verified = jwt.verify(
      token,
      getPasswordResetSecret(user.password)
    ) as PasswordResetJwtPayload;

    if (
      verified.purpose !== 'password-reset' ||
      verified.sub !== user.id ||
      verified.tokenVersion !== (user.tokenVersion ?? 0)
    ) {
      return null;
    }

    return {
      id: user.id,
      email: user.email,
      tokenVersion: user.tokenVersion ?? 0,
    };
  } catch {
    return null;
  }
}

export async function recordPasswordLifecycleEvent(params: {
  req?: Request;
  userId: string;
  action: PasswordLifecycleAction;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const auditClient = (
    prisma as unknown as {
      auditLog?: {
        create?: (args: unknown) => Promise<unknown>;
      };
    }
  ).auditLog;

  if (!auditClient?.create) return;

  try {
    await auditClient.create({
      data: {
        actorId: params.userId,
        action: params.action,
        targetType: 'User',
        targetId: params.userId,
        metadata: params.metadata ? JSON.parse(JSON.stringify(params.metadata)) : {},
        ipAddress: params.req ? getClientIp(params.req) : null,
        userAgent: params.req?.headers.get('user-agent') || null,
      },
    });
  } catch (err) {
    console.warn(`Skipped ${params.action} audit log write:`, err);
  }
}

/**
 * Determines whether the user has an established password they chose
 * (false when created via Google OAuth and never set/changed/reset yet).
 */
export async function hasUserConfiguredPassword(userId: string): Promise<boolean> {
  const auditClient = (
    prisma as unknown as {
      auditLog?: {
        findMany?: (args: unknown) => Promise<Array<{ action: string }>>;
      };
    }
  ).auditLog;

  if (!auditClient?.findMany) {
    return true;
  }

  try {
    const logs = await auditClient.findMany({
      where: {
        targetType: 'User',
        targetId: userId,
        action: {
          in: [
            'auth.google.account_created',
            'auth.password_set',
            'auth.password_changed',
            'auth.password_reset',
          ],
        },
      },
      select: { action: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    if (!Array.isArray(logs) || logs.length === 0) {
      return true;
    }

    const hasGoogleCreation = logs.some((l) => l.action === 'auth.google.account_created');
    if (!hasGoogleCreation) {
      return true;
    }

    return logs.some(
      (l) =>
        l.action === 'auth.password_set' ||
        l.action === 'auth.password_changed' ||
        l.action === 'auth.password_reset'
    );
  } catch {
    return true;
  }
}

export async function dispatchPasswordResetEmail(params: {
  email: string;
  name: string;
  resetUrl: string;
}): Promise<'email' | 'webhook' | 'local'> {
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  if (resendApiKey) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM?.trim() || 'Smart Campus <onboarding@resend.dev>',
        to: [params.email],
        subject: 'Reset your Smart Campus password',
        html: `<p>Hi ${params.name},</p><p>We received a request to reset your Smart Campus password. Click the link below within 15 minutes to set a new password:</p><p><a href="${params.resetUrl}">${params.resetUrl}</a></p><p>If you did not request this, you can safely ignore this email.</p>`,
      }),
    });
    if (!res.ok) {
      throw new Error(`Email delivery failed with status ${res.status}`);
    }
    return 'email';
  }

  const webhookUrl = process.env.PASSWORD_RESET_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: params.email,
        name: params.name,
        resetUrl: params.resetUrl,
        expiresInMinutes: 15,
      }),
    });
    if (!res.ok) {
      throw new Error(`Password reset webhook failed with status ${res.status}`);
    }
    return 'webhook';
  }

  if (process.env.NODE_ENV !== 'production') {
    console.info(`[PasswordReset] Reset link for ${params.email}: ${params.resetUrl}`);
  }
  return 'local';
}
