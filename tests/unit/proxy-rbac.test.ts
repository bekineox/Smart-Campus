import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';
import { proxy } from '@/proxy';

const TEST_SECRET = 'vitest-edge-jwt-secret-key-32-chars!!';

function signToken(payload: Record<string, unknown>, expiresIn: number | string = '15m') {
  return jwt.sign(payload, TEST_SECRET, { expiresIn } as jwt.SignOptions);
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
    const badToken = jwt.sign({ sub: 'u1', role: 'ADMIN' }, 'wrong-secret', { expiresIn: '15m' });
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
