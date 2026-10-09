import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { MockPrismaClient } = vi.hoisted(() => {
  return {
    MockPrismaClient: vi.fn(() => ({})),
  };
});

vi.mock('@prisma/client', () => {
  return {
    PrismaClient: MockPrismaClient,
  };
});

describe('Prisma Client', () => {
  const originalEnv = process.env.NODE_ENV;

  beforeEach(() => {
    vi.resetModules();
    delete (globalThis as any).prismaGlobal;
    vi.clearAllMocks();
  });

  afterEach(() => {
    if (originalEnv) vi.stubEnv('NODE_ENV', originalEnv); else vi.unstubAllEnvs();
    delete (globalThis as any).prismaGlobal;
  });

  it('instantiates new PrismaClient with development logging', async () => {
    vi.stubEnv('NODE_ENV', 'development');

    const { prisma } = await import('@/lib/prisma');

    expect(MockPrismaClient).toHaveBeenCalledTimes(1);
    expect(MockPrismaClient).toHaveBeenCalledWith({
      log: ['query', 'error', 'warn'],
    });
    expect((globalThis as any).prismaGlobal).toBe(prisma);
  });

  it('instantiates new PrismaClient with production logging and does not save to global', async () => {
    vi.stubEnv('NODE_ENV', 'production');

    const { prisma } = await import('@/lib/prisma');

    expect(MockPrismaClient).toHaveBeenCalledTimes(1);
    expect(MockPrismaClient).toHaveBeenCalledWith({
      log: ['error'],
    });
    expect((globalThis as any).prismaGlobal).toBeUndefined();
  });

  it('reuses the global instance if it exists', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const fakePrisma = { fake: 'instance' };
    (globalThis as any).prismaGlobal = fakePrisma;

    const { prisma } = await import('@/lib/prisma');

    expect(MockPrismaClient).not.toHaveBeenCalled();
    expect(prisma).toBe(fakePrisma);
  });
});
