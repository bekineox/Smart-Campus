import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createAuditLog, getAuditLogClient } from '@/lib/audit';

const { mockCreate, mockGetClientIp } = vi.hoisted(() => {
  return {
    mockCreate: vi.fn(),
    mockGetClientIp: vi.fn(),
  };
});

vi.mock('@/lib/prisma', () => {
  return {
    prisma: {
      auditLog: {
        create: mockCreate,
      },
    },
  };
});

vi.mock('@/lib/auth', () => {
  return {
    getClientIp: mockGetClientIp,
  };
});

describe('createAuditLog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates an audit log with the provided parameters', async () => {
    const mockRequest = new Request('http://localhost', {
      headers: {
        'user-agent': 'Test Agent',
      },
    });

    const mockActor = { id: 'user-123', email: 'test@example.com', role: 'admin' as any };
    mockGetClientIp.mockReturnValue('127.0.0.1');
    mockCreate.mockResolvedValue({ id: 'log-1' });

    const result = await createAuditLog({
      req: mockRequest,
      actor: mockActor,
      action: 'UPDATE_ISSUE',
      targetType: 'Issue',
      targetId: 'issue-456',
      metadata: { key: 'value' },
    });

    expect(mockGetClientIp).toHaveBeenCalledWith(mockRequest);
    expect(mockCreate).toHaveBeenCalledWith({
      data: {
        actorId: 'user-123',
        action: 'UPDATE_ISSUE',
        targetType: 'Issue',
        targetId: 'issue-456',
        metadata: { key: 'value' },
        ipAddress: '127.0.0.1',
        userAgent: 'Test Agent',
      },
    });
    expect(result).toEqual({ id: 'log-1' });
  });

  it('handles undefined targetId and metadata', async () => {
    const mockRequest = new Request('http://localhost');
    const mockActor = { id: 'user-123', email: 'test@example.com', role: 'admin' as any };
    mockGetClientIp.mockReturnValue('unknown');
    mockCreate.mockResolvedValue({ id: 'log-2' });

    await createAuditLog({
      req: mockRequest,
      actor: mockActor,
      action: 'LOGIN',
      targetType: 'Auth',
    });

    expect(mockCreate).toHaveBeenCalledWith({
      data: {
        actorId: 'user-123',
        action: 'LOGIN',
        targetType: 'Auth',
        targetId: null,
        metadata: undefined,
        ipAddress: 'unknown',
        userAgent: null,
      },
    });
  });

  it('sanitizes metadata by stringifying and parsing it', async () => {
    const mockRequest = new Request('http://localhost');
    const mockActor = { id: 'user-123', email: 'test@example.com', role: 'admin' as any };

    // An object with undefined values (which get stripped by JSON.stringify)
    const complexMetadata = { valid: 'data', invalid: undefined, nested: { alsoInvalid: undefined, num: 1 } };

    await createAuditLog({
      req: mockRequest,
      actor: mockActor,
      action: 'TEST',
      targetType: 'Test',
      metadata: complexMetadata,
    });

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          metadata: { valid: 'data', nested: { num: 1 } },
        }),
      })
    );
  });

  it('returns null and catches error if prisma create fails', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const mockRequest = new Request('http://localhost');
    const mockActor = { id: 'user-123', email: 'test@example.com', role: 'admin' as any };

    mockCreate.mockRejectedValue(new Error('DB Error'));

    const result = await createAuditLog({
      req: mockRequest,
      actor: mockActor,
      action: 'FAIL',
      targetType: 'Fail',
    });

    expect(result).toBeNull();
    expect(consoleSpy).toHaveBeenCalledWith('Failed to create audit log:', expect.any(Error));

    consoleSpy.mockRestore();
  });
});

describe('getAuditLogClient', () => {
  it('returns the auditLog client from prisma', () => {
    const client = getAuditLogClient();
    expect(client).toBeDefined();
    expect(client.create).toBe(mockCreate);
  });
});
