import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  findFirstUser,
  comparePassword,
  createLoginHistory,
  generateTokenPair,
  setAuthCookies,
  isRateLimited,
} = vi.hoisted(() => ({
  findFirstUser: vi.fn(),
  comparePassword: vi.fn(),
  createLoginHistory: vi.fn(),
  generateTokenPair: vi.fn(),
  setAuthCookies: vi.fn(),
  isRateLimited: vi.fn().mockReturnValue(false),
}));

vi.mock('bcrypt', () => ({
  default: {
    compare: comparePassword,
  },
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findFirst: findFirstUser,
    },
    loginHistory: {
      create: createLoginHistory,
    },
  },
}));

vi.mock('@/lib/auth', () => ({
  generateTokenPair,
  getClientIp: vi.fn().mockReturnValue('127.0.0.1'),
  setAuthCookies,
}));

vi.mock('@/lib/rate-limit', () => ({
  RateLimiter: vi.fn(function MockRateLimiter() {
    return { isRateLimited };
  }),
}));

import { POST } from '@/app/api/auth/login/route';

describe('POST /api/auth/login', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isRateLimited.mockReturnValue(false);
  });

  it('normalizes email case, verifies credentials, and sets auth cookies', async () => {
    findFirstUser.mockResolvedValue({
      id: 'user-admin',
      email: 'admin@university.edu',
      name: 'System Admin',
      password: 'hashed-password',
      role: 'ADMIN',
      departmentId: null,
      isManager: false,
    });
    comparePassword.mockResolvedValue(true);
    generateTokenPair.mockResolvedValue({
      accessToken: 'jwt-access',
      refreshToken: 'plain-refresh',
      refreshTokenId: 'rt-1',
    });
    createLoginHistory.mockResolvedValue({ id: 'lh-1' });

    const req = new Request('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'Admin@University.EDU',
        password: 'password123',
      }),
    });

    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(findFirstUser).toHaveBeenCalledWith({
      where: {
        email: {
          equals: 'admin@university.edu',
          mode: 'insensitive',
        },
      },
      include: { department: true },
    });
    expect(data.user).toEqual({
      id: 'user-admin',
      email: 'admin@university.edu',
      name: 'System Admin',
      role: 'ADMIN',
      departmentId: null,
      isManager: false,
    });
    expect(setAuthCookies).toHaveBeenCalledTimes(1);
  });

  it('returns 401 on wrong password', async () => {
    findFirstUser.mockResolvedValue({
      id: 'user-1',
      email: 'admin@university.edu',
      password: 'hashed-password',
      role: 'ADMIN',
      name: 'System Admin',
    });
    comparePassword.mockResolvedValue(false);

    const req = new Request('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@university.edu',
        password: 'wrong-password',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('returns 503 with clear message when database connection fails', async () => {
    const dbError = new Error("Can't reach database server at host:5432");
    dbError.name = 'PrismaClientInitializationError';
    findFirstUser.mockRejectedValue(dbError);

    const req = new Request('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@university.edu',
        password: 'password123',
      }),
    });

    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(503);
    expect(data.message).toContain('Database connection unavailable');
  });

  it('returns 403 when a valid user account is suspended', async () => {
    findFirstUser.mockResolvedValue({
      id: 'user-suspended',
      email: 'suspended@university.edu',
      name: 'Suspended Tech',
      password: 'hashed-password',
      role: 'STAFF',
      isActive: false,
    });
    comparePassword.mockResolvedValue(true);

    const req = new Request('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'suspended@university.edu',
        password: 'password123',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(403);
    expect(generateTokenPair).not.toHaveBeenCalled();
  });
});
