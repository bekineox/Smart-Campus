import { describe, expect, it, vi, beforeEach } from 'vitest';
import { createAuditLog } from '@/lib/audit';

// Hoist mock setup
const { mockCreate } = vi.hoisted(() => ({
  mockCreate: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    auditLog: {
      create: mockCreate,
    },
  },
}));

describe('createAuditLog', () => {
  beforeEach(() => {
    mockCreate.mockReset();
    vi.clearAllMocks();
  });

  it('successfully creates an audit log', async () => {
    mockCreate.mockResolvedValue({ id: 'audit-1' });

    const req = new Request('http://localhost', {
      headers: { 'user-agent': 'test-agent' },
    });

    const actor = { id: 'user-1', email: 'test@test.com', role: 'STUDENT' as const, name: 'Test User' };

    const result = await createAuditLog({
      req,
      actor,
      action: 'LOGIN',
      targetType: 'USER',
      targetId: 'user-1',
      metadata: { key: 'value' },
    });

    expect(result).toEqual({ id: 'audit-1' });
    expect(mockCreate).toHaveBeenCalledWith({
      data: {
        actorId: 'user-1',
        action: 'LOGIN',
        targetType: 'USER',
        targetId: 'user-1',
        metadata: { key: 'value' },
        ipAddress: 'unknown',
        userAgent: 'test-agent',
      }
    });
  });

  it('handles error during create and returns null', async () => {
    mockCreate.mockRejectedValue(new Error('DB Error'));
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const req = new Request('http://localhost');
    const actor = { id: 'user-1', email: 'test@test.com', role: 'STUDENT' as const, name: 'Test User' };

    const result = await createAuditLog({
      req,
      actor,
      action: 'LOGIN',
      targetType: 'USER',
    });

    expect(result).toBeNull();
    expect(consoleErrorSpy).toHaveBeenCalledWith('Failed to create audit log:', expect.any(Error));

    consoleErrorSpy.mockRestore();
  });
});
