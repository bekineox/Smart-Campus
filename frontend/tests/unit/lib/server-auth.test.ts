import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  cookiesGet: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
  fetchMock: vi.fn(),
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: mocks.cookiesGet,
  }),
}));

vi.mock('next/navigation', () => ({
  redirect: mocks.redirect,
}));

import {
  enforceServerDepartmentManager,
  enforceServerPortalRole,
  getServerAuthenticatedUser,
} from '@/lib/server-auth';

describe('enforceServerDepartmentManager', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = mocks.fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('redirects non-manager STAFF users to /department/dashboard before rendering page', async () => {
    mocks.cookiesGet.mockReturnValue({ value: 'valid-jwt' });
    mocks.fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 'tech-1',
        role: 'STAFF',
        isManager: false,
        departmentId: 'dept-1',
      }),
    });

    await expect(enforceServerDepartmentManager()).rejects.toThrow(
      'NEXT_REDIRECT:/department/dashboard'
    );
    expect(mocks.redirect).toHaveBeenCalledWith('/department/dashboard');
  });

  it('redirects STUDENT, ADMIN, and UNION_PRESIDENT callers to their own portal dashboards', async () => {
    mocks.cookiesGet.mockReturnValue({ value: 'student-jwt' });
    mocks.fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 'stu-1',
        role: 'STUDENT',
      }),
    });
    await expect(enforceServerDepartmentManager()).rejects.toThrow(
      'NEXT_REDIRECT:/student/dashboard'
    );

    mocks.fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 'admin-1',
        role: 'ADMIN',
      }),
    });
    await expect(enforceServerDepartmentManager()).rejects.toThrow(
      'NEXT_REDIRECT:/admin/dashboard'
    );

    mocks.fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 'union-1',
        role: 'UNION_PRESIDENT',
      }),
    });
    await expect(enforceServerDepartmentManager()).rejects.toThrow(
      'NEXT_REDIRECT:/union-studio'
    );
  });

  it('allows department managers to proceed without redirect', async () => {
    mocks.cookiesGet.mockReturnValue({ value: 'mgr-jwt' });
    mocks.fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 'mgr-1',
        role: 'STAFF',
        isManager: true,
        departmentId: 'dept-1',
      }),
    });

    await expect(enforceServerDepartmentManager()).resolves.toBeUndefined();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it('defers safely to client refresh guard when access cookie is missing or expired', async () => {
    mocks.cookiesGet.mockReturnValue(undefined);
    await expect(enforceServerDepartmentManager()).resolves.toBeUndefined();
    expect(mocks.fetchMock).not.toHaveBeenCalled();

    mocks.cookiesGet.mockReturnValue({ value: 'expired-jwt' });
    mocks.fetchMock.mockResolvedValue({
      ok: false,
      status: 401,
    });
    await expect(enforceServerDepartmentManager()).resolves.toBeUndefined();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

describe('getServerAuthenticatedUser & enforceServerPortalRole', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = mocks.fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('returns null without hitting the backend when the access cookie is missing', async () => {
    mocks.cookiesGet.mockReturnValue(undefined);
    await expect(getServerAuthenticatedUser()).resolves.toBeNull();
    expect(mocks.fetchMock).not.toHaveBeenCalled();
  });

  it('hydrates a sanitized, serializable session user from the backend profile', async () => {
    mocks.cookiesGet.mockReturnValue({ value: 'valid-jwt' });
    mocks.fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 'mgr-1',
        email: 'mgr@amu.edu.et',
        name: 'Manager Staff',
        role: 'STAFF',
        departmentId: 'dept-1',
        isManager: true,
        tokenVersion: 3,
      }),
    });

    await expect(getServerAuthenticatedUser()).resolves.toEqual({
      id: 'mgr-1',
      email: 'mgr@amu.edu.et',
      name: 'Manager Staff',
      role: 'STAFF',
      departmentId: 'dept-1',
      isManager: true,
    });
  });

  it('redirects mismatched roles server-side and allows permitted roles', () => {
    const staff = {
      id: 'tech-1',
      email: 'tech@amu.edu.et',
      name: 'Tech',
      role: 'STAFF',
      departmentId: 'dept-1',
      isManager: false,
    };

    expect(() => enforceServerPortalRole(staff, 'STUDENT')).toThrow(
      'NEXT_REDIRECT:/department/dashboard'
    );
    expect(() => enforceServerPortalRole(null, 'STUDENT')).not.toThrow();
    expect(() =>
      enforceServerPortalRole({ ...staff, role: 'ADMIN' }, ['UNION_PRESIDENT', 'ADMIN'])
    ).not.toThrow();
  });
});
