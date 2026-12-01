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

type AuditingLevelValue = 'MINIMAL' | 'NORMAL' | 'VERBOSE';

type SystemConfigFindClient = {
  findUnique?: (args: {
    where: { id: string };
    select: { auditingLevel: boolean };
  }) => Promise<{ auditingLevel?: AuditingLevelValue } | null>;
};

const CRITICAL_ACTION_PATTERN =
  /^(admin\.|auth\.)|delete|suspend|revoke|escalate|reject|maintenance|system_config/i;

let cachedAuditingLevel: AuditingLevelValue | null = null;
let cachedAuditingLevelAt = 0;
const AUDIT_LEVEL_CACHE_TTL_MS = 10_000;

export function resetAuditingLevelCache(): void {
  cachedAuditingLevel = null;
  cachedAuditingLevelAt = 0;
}

async function resolveAuditingLevel(): Promise<AuditingLevelValue> {
  const isTest = process.env.NODE_ENV === 'test';
  if (!isTest && cachedAuditingLevel && Date.now() - cachedAuditingLevelAt < AUDIT_LEVEL_CACHE_TTL_MS) {
    return cachedAuditingLevel;
  }

  try {
    const systemConfig = (prisma as unknown as { systemConfig?: SystemConfigFindClient }).systemConfig;
    if (typeof systemConfig?.findUnique !== 'function') {
      return 'NORMAL';
    }
    const row = await systemConfig.findUnique({
      where: { id: 'default' },
      select: { auditingLevel: true },
    });
    const level =
      row?.auditingLevel === 'MINIMAL' || row?.auditingLevel === 'VERBOSE' || row?.auditingLevel === 'NORMAL'
        ? row.auditingLevel
        : 'NORMAL';
    if (!isTest) {
      cachedAuditingLevel = level;
      cachedAuditingLevelAt = Date.now();
    }
    return level;
  } catch {
    return 'NORMAL';
  }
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
    const auditingLevel = await resolveAuditingLevel();
    if (auditingLevel === 'MINIMAL' && !CRITICAL_ACTION_PATTERN.test(params.action)) {
      return null;
    }

    let enrichedMetadata = params.metadata;
    if (auditingLevel === 'VERBOSE') {
      const requestDetails = {
        auditingLevel: 'VERBOSE',
        requestMethod: params.req.method,
        requestUrl: params.req.url,
      };
      enrichedMetadata =
        params.metadata && typeof params.metadata === 'object' && !Array.isArray(params.metadata)
          ? { ...(params.metadata as Record<string, unknown>), ...requestDetails }
          : params.metadata === undefined
            ? requestDetails
            : { value: params.metadata, ...requestDetails };
    }

    return await auditClient().create({
      data: {
        actorId: params.actor.id,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId ?? null,
        metadata: sanitizeMetadata(enrichedMetadata),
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
