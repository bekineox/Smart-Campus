import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const {
  verifyIdToken,
  findUnique,
  createUser,
  createLoginHistory,
  generateTokenPair,
  setAuthCookies,
  isRateLimited,
} = vi.hoisted(() => ({
  verifyIdToken: vi.fn(),
  findUnique: vi.fn(),
  createUser: vi.fn(),
  createLoginHistory: vi.fn(),
  generateTokenPair: vi.fn(),
  setAuthCookies: vi.fn(),
  isRateLimited: vi.fn().mockReturnValue(false),
}));

vi.mock('google-auth-library', () => ({
  OAuth2Client: vi.fn(function MockOAuth2Client() {
    return { verifyIdToken };
  }),
}));

vi.mock('bcrypt', () => ({
  default: {
    hash: vi.fn().mockResolvedValue('hashed-random-password'),
  },
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique,
      create: createUser,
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
  RateLimiter: vi.fn().mockImplementation(() => ({
    isRateLimited,
  })),
}));

import { POST } from '@/app/api/auth/google/route';

function makeRequest(body: unknown) {
  return new Request('http://localhost:3000/api/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'user-agent': 'Vitest' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/auth/google', () => {
  const originalClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const originalServerClientId = process.env.GOOGLE_CLIENT_ID;

  beforeEach(() => {
    vi.clearAllMocks();
    isRateLimited.mockReturnValue(false);
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = 'test-google-client-id.apps.googleusercontent.com';
    delete process.env.GOOGLE_CLIENT_ID;
    generateTokenPair.mockResolvedValue({
      accessToken: 'access-123',
      refreshToken: 'refresh-123',
    });
  });

  afterEach(() => {
    if (originalClientId !== undefined) process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = originalClientId;
    else delete process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (originalServerClientId !== undefined) process.env.GOOGLE_CLIENT_ID = originalServerClientId;
    else delete process.env.GOOGLE_CLIENT_ID;
  });

  it('returns 503 when Google Client ID is not configured', async () => {
    delete process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    const res = await POST(makeRequest({ token: 'some-token' }));
    expect(res.status).toBe(503);
  });

  it('returns 400 when token is missing', async () => {
    const res = await POST(makeRequest({}));
    expect(res.status).toBe(400);
  });

  it('returns 401 when Google token verification throws', async () => {
    verifyIdToken.mockRejectedValue(new Error('Invalid token'));
    const res = await POST(makeRequest({ token: 'bad-token' }));
    expect(res.status).toBe(401);
  });

  it('returns 401 when Google account email is not verified', async () => {
    verifyIdToken.mockResolvedValue({
      getPayload: () => ({ email: 'alice@student.edu', email_verified: false, name: 'Alice' }),
    });
    const res = await POST(makeRequest({ token: 'valid-token' }));
    expect(res.status).toBe(401);
    const data = await res.json();
    expect(data.message).toMatch(/not verified/i);
  });

  it('logs in an existing user with verified Google email and sets auth cookies', async () => {
    verifyIdToken.mockResolvedValue({
      getPayload: () => ({ email: 'alice@student.edu', email_verified: true, name: 'Alice' }),
    });
    findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'alice@student.edu',
      name: 'Alice',
      role: 'STUDENT',
      departmentId: null,
      isManager: false,
    });

    const res = await POST(makeRequest({ token: 'valid-token' }));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.user.email).toBe('alice@student.edu');
    expect(createUser).not.toHaveBeenCalled();
    expect(createLoginHistory).toHaveBeenCalledTimes(1);
    expect(setAuthCookies).toHaveBeenCalledTimes(1);
  });

  it('creates a new STUDENT user on first Google sign-in', async () => {
    verifyIdToken.mockResolvedValue({
      getPayload: () => ({ email: 'newuser@student.edu', email_verified: true, name: 'New Student' }),
    });
    findUnique.mockResolvedValue(null);
    createUser.mockResolvedValue({
      id: 'user-2',
      email: 'newuser@student.edu',
      name: 'New Student',
      role: 'STUDENT',
      departmentId: null,
      isManager: false,
    });

    const res = await POST(makeRequest({ token: 'valid-token' }));
    expect(res.status).toBe(200);
    expect(createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: 'newuser@student.edu',
          name: 'New Student',
          role: 'STUDENT',
        }),
      })
    );
    expect(setAuthCookies).toHaveBeenCalledTimes(1);
  });

  it('returns 429 when rate limited', async () => {
    isRateLimited.mockReturnValue(true);
    const res = await POST(makeRequest({ token: 'valid-token' }));
    expect(res.status).toBe(429);
  });
});
