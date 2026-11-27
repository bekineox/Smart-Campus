import { prisma } from '@/lib/prisma';

export interface AuthUserSource {
  id: string;
  email: string;
  name: string;
  role: string;
  departmentId?: string | null;
  isManager?: boolean | null;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function serializeAuthUser(user: AuthUserSource) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    departmentId: user.departmentId ?? null,
    isManager: Boolean(user.isManager),
  };
}

export async function parseJsonBody(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

export async function recordLoginHistorySafely(
  userId: string,
  ipAddress: string,
  userAgent?: string,
): Promise<void> {
  try {
    await prisma.loginHistory.create({
      data: {
        userId,
        ipAddress: ipAddress || 'unknown',
        userAgent: userAgent || null,
      },
    });
  } catch (error) {
    console.warn('Login history write skipped:', error);
  }
}

const DB_ERROR_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND']);

export function isDatabaseConnectionError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const errObj = error as { name?: string; code?: string; message?: string };

  if (errObj.name === 'PrismaClientInitializationError') return true;
  if (errObj.code && DB_ERROR_CODES.has(errObj.code)) return true;

  const message = typeof errObj.message === 'string' ? errObj.message : '';
  return (
    message.includes("Can't reach database server") ||
    message.includes('ECONNREFUSED') ||
    message.includes('ETIMEDOUT') ||
    message.includes('Connection terminated')
  );
}
