import { createHmac } from 'crypto';
import { afterEach, describe, expect, it, vi, beforeEach } from 'vitest';
import { NextResponse } from 'next/server';
import {
  getClientIp,
  getCookieValue,
  hashRefreshToken,
  isHttpsRequest,
  REFRESH_TOKEN_COOKIE,
  getAuthUser,
  ACCESS_TOKEN_COOKIE,
  setAuthCookies,
} from '@/lib/auth';


const { mockVerify, mockFindUnique } = vi.hoisted(() => ({
  mockVerify: vi.fn(),
  mockFindUnique: vi.fn(),
}));

vi.mock('jsonwebtoken', () => ({
  default: {
    verify: mockVerify,
    sign: vi.fn(),
  }
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: mockFindUnique,
    }
  }
}));

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env.JWT_SECRET = ORIGINAL_ENV.JWT_SECRET;
  process.env.REFRESH_TOKEN_SECRET = ORIGINAL_ENV.REFRESH_TOKEN_SECRET;
});

describe('hashRefreshToken', () => {
  it('produces a deterministic 64-char hex HMAC-SHA256 digest', () => {
    const token = 'a-refresh-token';
    const hash1 = hashRefreshToken(token);
    const hash2 = hashRefreshToken(token);

    expect(hash1).toBe(hash2);
    expect(hash1).toMatch(/^[0-9a-f]{64}$/);
  });

  it('falls back to JWT_SECRET when REFRESH_TOKEN_SECRET is not set', () => {
    process.env.JWT_SECRET = 'jwt-unit-secret';
    delete process.env.REFRESH_TOKEN_SECRET;
    const expected = createHmac('sha256', 'jwt-unit-secret')
      .update('token-123')
      .digest('hex');
    expect(hashRefreshToken('token-123')).toBe(expected);
  });
  it('throws if JWT_SECRET is not set and REFRESH_TOKEN_SECRET is not set', () => {
    delete process.env.JWT_SECRET;
    delete process.env.REFRESH_TOKEN_SECRET;
    expect(() => hashRefreshToken('token-123')).toThrow('JWT_SECRET must be configured.');
  });

  it('prefers REFRESH_TOKEN_SECRET over JWT_SECRET', () => {
    process.env.JWT_SECRET = 'jwt-unit-secret';
    process.env.REFRESH_TOKEN_SECRET = 'refresh-unit-secret';

    const expected = createHmac('sha256', 'refresh-unit-secret')
      .update('token-123')
      .digest('hex');

    expect(hashRefreshToken('token-123')).toBe(expected);
  });

  it('produces different hashes for the same token under different secrets', () => {
    process.env.REFRESH_TOKEN_SECRET = 'secret-a';
    const hashA = hashRefreshToken('same-token');

    process.env.REFRESH_TOKEN_SECRET = 'secret-b';
    const hashB = hashRefreshToken('same-token');

    expect(hashA).not.toBe(hashB);
  });
});

describe('getCookieValue', () => {
  it('parses the refresh token cookie from the Cookie header', () => {
    const req = new Request('http://localhost/api/auth/refresh', {
      headers: { cookie: `foo=bar; ${REFRESH_TOKEN_COOKIE}=abc123; other=1` },
    });
    expect(getCookieValue(req, REFRESH_TOKEN_COOKIE)).toBe('abc123');
  });

  it('decodes URL-encoded values', () => {
    const req = new Request('http://localhost/', {
      headers: { cookie: 'sc_access_token=abc%3D%3D.def' },
    });
    expect(getCookieValue(req, 'sc_access_token')).toBe('abc==.def');
  });

  it('returns null when the cookie is absent', () => {
    const req = new Request('http://localhost/', { headers: { cookie: 'foo=bar' } });
    expect(getCookieValue(req, REFRESH_TOKEN_COOKIE)).toBeNull();
    expect(getCookieValue(new Request('http://localhost/'), REFRESH_TOKEN_COOKIE)).toBeNull();
  });
});

describe('getClientIp', () => {
  it('uses the ip property natively provided by NextRequest when available', () => {
    const req = new Request('http://localhost/', {
      headers: { 'x-forwarded-for': '203.0.113.7, 10.0.0.1' },
    });
    (req as any).ip = '192.168.1.100';
    expect(getClientIp(req)).toBe('192.168.1.100');
  });

  it('correctly picks the right-most IP in x-forwarded-for', () => {
    const req = new Request('http://localhost/', {
      headers: { 'x-forwarded-for': '8.8.8.8, 203.0.113.7, 192.168.1.1, 10.0.0.1' },
    });
    expect(getClientIp(req)).toBe('10.0.0.1');
  });

  it('falls back to x-real-ip if x-forwarded-for is missing', () => {
    const req = new Request('http://localhost/', {
      headers: {
        'x-real-ip': '203.0.113.8',
      },
    });
    expect(getClientIp(req)).toBe('203.0.113.8');
  });

  it('falls back to "unknown" without the header', () => {
    expect(getClientIp(new Request('http://localhost/'))).toBe('unknown');
  });
});


describe('getAuthUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = 'test-secret';
  });

  it('returns user on valid token and successful database lookup', async () => {
    mockVerify.mockReturnValue({ sub: 'user-123', tokenVersion: 1 });
    mockFindUnique.mockResolvedValue({
      id: 'user-123',
      email: 'test@example.com',
      name: 'Test User',
      role: 'STUDENT',
      departmentId: null,
      isManager: false,
      tokenVersion: 1,
    });

    const req = new Request('http://localhost/', {
      headers: { authorization: 'Bearer valid-token' },
    });
    const user = await getAuthUser(req);

    expect(user).not.toBeNull();
    expect(user?.id).toBe('user-123');
    expect(mockVerify).toHaveBeenCalledWith('valid-token', 'test-secret');
    expect(mockFindUnique).toHaveBeenCalledWith({
      where: { id: 'user-123' },
      select: expect.any(Object),
    });
  });

  it('returns null if jwt.verify throws (invalid token)', async () => {
    mockVerify.mockImplementation(() => {
      throw new Error('invalid token');
    });

    const req = new Request('http://localhost/', {
      headers: { authorization: 'Bearer invalid-token' },
    });
    const user = await getAuthUser(req);

    expect(user).toBeNull();
    expect(mockFindUnique).not.toHaveBeenCalled();
  });

  it('returns null if prisma.user.findUnique throws (database error)', async () => {
    mockVerify.mockReturnValue({ sub: 'user-123', tokenVersion: 1 });
    mockFindUnique.mockImplementation(() => {
      throw new Error('db connection error');
    });

    const req = new Request('http://localhost/', {
      headers: { authorization: 'Bearer valid-token' },
    });
    const user = await getAuthUser(req);

    expect(user).toBeNull();
  });

  it('returns null if token version mismatches', async () => {
    mockVerify.mockReturnValue({ sub: 'user-123', tokenVersion: 1 });
    mockFindUnique.mockResolvedValue({
      id: 'user-123',
      tokenVersion: 2, // Mismatch
    });

    const req = new Request('http://localhost/', {
      headers: { authorization: 'Bearer valid-token' },
    });
    const user = await getAuthUser(req);

    expect(user).toBeNull();
  });

  it('returns null if user not found in database', async () => {
    mockVerify.mockReturnValue({ sub: 'user-123', tokenVersion: 1 });
    mockFindUnique.mockResolvedValue(null);

    const req = new Request('http://localhost/', {
      headers: { authorization: 'Bearer valid-token' },
    });
    const user = await getAuthUser(req);

    expect(user).toBeNull();
  });

  it('returns null if user account is suspended (isActive === false)', async () => {
    mockVerify.mockReturnValue({ sub: 'user-123', tokenVersion: 1 });
    mockFindUnique.mockResolvedValue({
      id: 'user-123',
      email: 'tech@campus.edu',
      name: 'Suspended Tech',
      role: 'STAFF',
      tokenVersion: 1,
      isActive: false,
    });

    const req = new Request('http://localhost/', {
      headers: { authorization: 'Bearer valid-token' },
    });
    const user = await getAuthUser(req);

    expect(user).toBeNull();
  });
});

describe('isHttpsRequest & setAuthCookies', () => {
  it('returns false for plain HTTP localhost requests', () => {
    const req = new Request('http://localhost:3000/api/auth/login');
    expect(isHttpsRequest(req)).toBe(false);

    const response = NextResponse.json({ ok: true });
    setAuthCookies(response, { accessToken: 'a', refreshToken: 'r' }, req);
    expect(response.cookies.get(ACCESS_TOKEN_COOKIE)?.secure).toBe(false);
  });

  it('returns true when x-forwarded-proto is https', () => {
    const req = new Request('http://localhost:3000/api/auth/login', {
      headers: { 'x-forwarded-proto': 'https' },
    });
    expect(isHttpsRequest(req)).toBe(true);

    const response = NextResponse.json({ ok: true });
    setAuthCookies(response, { accessToken: 'a', refreshToken: 'r' }, req);
    expect(response.cookies.get(ACCESS_TOKEN_COOKIE)?.secure).toBe(true);
  });
});
