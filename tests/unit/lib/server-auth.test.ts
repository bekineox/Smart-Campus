import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  cookiesGet: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
  userFromAccessToken: vi.fn(),
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: mocks.cookiesGet,
  }),
}));

vi.mock('next/navigation', () => ({
  redirect: mocks.redirect,
}));

vi.mock('@/lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/auth')>();
  return {
    ...actual,
    userFromAccessToken: mocks.userFromAccessToken,
  };
});

import { enforceServerDepartmentManager } from '@/lib/server-auth';

describe('enforceServerDepartmentManager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects non-manager STAFF users to /department/dashboard before rendering page', async () => {
    mocks.cookiesGet.mockReturnValue({ value: 'valid-jwt' });
    mocks.userFromAccessToken.mockResolvedValue({
      id: 'tech-1',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });

    await expect(enforceServerDepartmentManager()).rejects.toThrow(
      'NEXT_REDIRECT:/department/dashboard'
    );
    expect(mocks.redirect).toHaveBeenCalledWith('/department/dashboard');
  });

  it('redirects STUDENT and ADMIN callers to their own portal dashboards', async () => {
    mocks.cookiesGet.mockReturnValue({ value: 'student-jwt' });
    mocks.userFromAccessToken.mockResolvedValue({
      id: 'stu-1',
      role: 'STUDENT',
    });
    await expect(enforceServerDepartmentManager()).rejects.toThrow(
      'NEXT_REDIRECT:/student/dashboard'
    );

    mocks.userFromAccessToken.mockResolvedValue({
      id: 'admin-1',
      role: 'ADMIN',
    });
    await expect(enforceServerDepartmentManager()).rejects.toThrow(
      'NEXT_REDIRECT:/admin/dashboard'
    );
  });

  it('allows department managers to proceed without redirect', async () => {
    mocks.cookiesGet.mockReturnValue({ value: 'mgr-jwt' });
    mocks.userFromAccessToken.mockResolvedValue({
      id: 'mgr-1',
      role: 'STAFF',
      isManager: true,
      departmentId: 'dept-1',
    });

    await expect(enforceServerDepartmentManager()).resolves.toBeUndefined();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it('defers safely to client refresh guard when access cookie is missing or expired', async () => {
    mocks.cookiesGet.mockReturnValue(undefined);
    await expect(enforceServerDepartmentManager()).resolves.toBeUndefined();
    expect(mocks.userFromAccessToken).not.toHaveBeenCalled();

    mocks.cookiesGet.mockReturnValue({ value: 'expired-jwt' });
    mocks.userFromAccessToken.mockResolvedValue(null);
    await expect(enforceServerDepartmentManager()).resolves.toBeUndefined();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});
