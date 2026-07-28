import { prisma } from './prisma';
import { getClientIp, type AuthenticatedUser } from './auth';

type AuditLogCreateArgs = {
  data: {
    actorId?: string | null;
    action: string;
    targetType: string;
    targetId?: string | null;
    metadata?: unknown;
    ipAddress?: string | null;
    userAgent?: string | null;
  };
};

type AuditLogClient = {
  create(args: AuditLogCreateArgs): Promise<unknown>;
  findMany(args: unknown): Promise<unknown[]>;
};

function auditClient() {
  return (prisma as unknown as { auditLog: AuditLogClient }).auditLog;
}

function sanitizeMetadata(value: unknown): unknown {
  if (value === undefined) return undefined;
  return JSON.parse(JSON.stringify(value));
}

export async function createAuditLog(params: {
  req: Request;
  actor: AuthenticatedUser;
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata?: unknown;
}) {
  try {
    return await auditClient().create({
      data: {
        actorId: params.actor.id,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId ?? null,
        metadata: sanitizeMetadata(params.metadata),
        ipAddress: getClientIp(params.req),
        userAgent: params.req.headers.get('user-agent'),
      },
    });
  } catch (error) {
    console.error('Failed to create audit log:', error);
    return null;
  }
}

export function getAuditLogClient() {
  return auditClient();
}
