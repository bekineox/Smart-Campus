import { createHmac } from 'node:crypto';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { proxy } from '@/proxy';

const TEST_SECRET = 'vitest-edge-jwt-secret-key-32-chars!!';

function signHs256Jwt(
  payload: Record<string, unknown>,
  secret: string,
  expiresInSeconds = 15 * 60
): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(
    JSON.stringify({ ...payload, iat: nowSec, exp: nowSec + expiresInSeconds })
  ).toString('base64url');
  const data = `${header}.${body}`;
  const sig = createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function signToken(payload: Record<string, unknown>, expiresInSeconds = 15 * 60) {
  return signHs256Jwt(payload, TEST_SECRET, expiresInSeconds);
}

describe('proxy Edge RBAC & JWT verification', () => {
  const originalSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = TEST_SECRET;
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated requests to /login with redirect parameter', async () => {
    const req = new NextRequest('http://localhost/admin/users?page=2');
    const res = await proxy(req);
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(
      'http://localhost/login?redirect=%2Fadmin%2Fusers%3Fpage%3D2'
    );
  });

  it('fails closed when sc_access_token signature is forged and no refresh token exists', async () => {
    const badToken = signHs256Jwt({ sub: 'u1', role: 'ADMIN' }, 'wrong-secret', 15 * 60);
    const req = new NextRequest('http://localhost/admin/dashboard', {
      headers: {
        cookie: `sc_access_token=${badToken}; sc_auth_present=1`,
      },
    });
    const res = await proxy(req);
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toContain('/login');
  });

  it('redirects STUDENT and STAFF away from /admin/* server-side based on verified JWT role', async () => {
    const studentToken = signToken({ sub: 'stu-1', role: 'STUDENT', tokenVersion: 0 });
    const studentReq = new NextRequest('http://localhost/admin/users', {
      headers: { cookie: `sc_access_token=${studentToken}` },
    });
    const studentRes = await proxy(studentReq);
    expect(studentRes.status).toBe(307);
    expect(studentRes.headers.get('location')).toBe('http://localhost/student/dashboard');

    const staffToken = signToken({ sub: 'stf-1', role: 'STAFF', tokenVersion: 0 });
    const staffReq = new NextRequest('http://localhost/admin/assignments', {
      headers: { cookie: `sc_access_token=${staffToken}` },
    });
    const staffRes = await proxy(staffReq);
    expect(staffRes.status).toBe(307);
    expect(staffRes.headers.get('location')).toBe('http://localhost/department/dashboard');
  });

  it('allows verified ADMIN token into /admin/* routes', async () => {
    const adminToken = signToken({ sub: 'adm-1', role: 'ADMIN', tokenVersion: 0 });
    const req = new NextRequest('http://localhost/admin/audit-logs', {
      headers: { cookie: `sc_access_token=${adminToken}` },
    });
    const res = await proxy(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('location')).toBeNull();
  });

  it('allows expired access token when refresh token cookie exists so PortalShell can refresh', async () => {
    const expiredToken = signToken({ sub: 'adm-1', role: 'ADMIN', tokenVersion: 0 }, -10);
    const req = new NextRequest('http://localhost/admin/dashboard', {
      headers: { cookie: `sc_access_token=${expiredToken}; sc_refresh_token=opaque-refresh` },
    });
    const res = await proxy(req);
    expect(res.status).toBe(200);
  });
});
