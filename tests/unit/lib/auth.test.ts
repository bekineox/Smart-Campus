import { createHmac } from 'crypto';
import { afterEach, describe, expect, it } from 'vitest';
import {
  getClientIp,
  getCookieValue,
  hashRefreshToken,
  REFRESH_TOKEN_COOKIE,
} from '@/lib/auth';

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
  it('uses the right-most x-forwarded-for entry to prevent IP spoofing', () => {
    const req = new Request('http://localhost/', {
      headers: { 'x-forwarded-for': '203.0.113.7, 10.0.0.1' },
    });
    expect(getClientIp(req)).toBe('10.0.0.1');
  });

  it('falls back to "unknown" without the header', () => {
    expect(getClientIp(new Request('http://localhost/'))).toBe('unknown');
  });
});
