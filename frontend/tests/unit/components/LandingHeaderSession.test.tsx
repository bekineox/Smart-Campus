import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionProvider } from '@/components/providers/session-provider';
import { UnionContentProvider } from '@/features/landing/useUnionContent';
import { LandingHeader } from '@/features/landing/components/LandingHeader';

function renderHeaderWithSession() {
  return render(
    <SessionProvider>
      <UnionContentProvider>
        <LandingHeader />
      </UnionContentProvider>
    </SessionProvider>
  );
}

function clearAuthCookies() {
  document.cookie = 'sc_auth_present=; path=/; max-age=0';
}

describe('LandingHeader returning session behavior', () => {
  beforeEach(() => {
    localStorage.clear();
    clearAuthCookies();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
    clearAuthCookies();
    vi.unstubAllGlobals();
  });

  it('shows Sign in and Join the Union with zero auth calls when logged out', () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ hasLiveData: false, blocks: [] }), { status: 200 })
    );
    vi.stubGlobal('fetch', fetchMock);

    renderHeaderWithSession();

    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Join the Union' })).toHaveAttribute('href', '/register');
    expect(screen.queryByRole('link', { name: 'Dashboard' })).not.toBeInTheDocument();

    const authCalls = fetchMock.mock.calls.filter(([url]) =>
      String(url).includes('/api/auth/')
    );
    expect(authCalls).toHaveLength(0);
  });

  it('shows Dashboard button and account menu for a returning ADMIN session and supports in-place Sign out', async () => {
    const adminUser = {
      id: 'admin-1',
      email: 'admin@amu.edu.et',
      name: 'Bekalu Admin',
      role: 'ADMIN',
      departmentId: null,
      isManager: false,
    };
    localStorage.setItem('token', '__smart_campus_cookie_auth__');
    localStorage.setItem('smartCampusUser', JSON.stringify(adminUser));

    const fetchMock = vi.fn((url: string) => {
      if (url === '/api/auth/profile') {
        return Promise.resolve(new Response(JSON.stringify(adminUser), { status: 200 }));
      }
      if (url === '/api/auth/logout') {
        return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderHeaderWithSession();

    const dashboardLink = await screen.findByRole('link', { name: 'Dashboard' });
    expect(dashboardLink).toHaveAttribute('href', '/admin/dashboard');
    expect(screen.queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Join the Union' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Account menu/i }));
    expect(await screen.findByText('Administrator')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Profile & Settings/i })).toHaveAttribute(
      'href',
      '/admin/profile'
    );

    fireEvent.click(screen.getByRole('menuitem', { name: /Sign out/i }));

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/logout',
      expect.objectContaining({ method: 'POST', credentials: 'include' })
    );
  });

  it('silently refreshes expired access token via cookie when returning later and resolves role Dashboard route', async () => {
    document.cookie = 'sc_auth_present=1; path=/';
    const unionUser = {
      id: 'union-1',
      email: 'president@amu.edu.et',
      name: 'Union Lead',
      role: 'UNION_PRESIDENT',
      departmentId: null,
      isManager: false,
    };

    const fetchMock = vi.fn((url: string) => {
      if (url === '/api/auth/profile') {
        return Promise.resolve(new Response(JSON.stringify({ message: 'Unauthorized' }), { status: 401 }));
      }
      if (url === '/api/auth/refresh') {
        return Promise.resolve(
          new Response(JSON.stringify({ user: unionUser }), { status: 200 })
        );
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderHeaderWithSession();

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
        'href',
        '/union-studio'
      );
    });
  });

  it('clears stale session UI without redirecting if refresh token was revoked (401)', async () => {
    localStorage.setItem('token', '__smart_campus_cookie_auth__');
    localStorage.setItem(
      'smartCampusUser',
      JSON.stringify({
        id: 'stu-1',
        email: 'student@amu.edu.et',
        name: 'Dawit',
        role: 'STUDENT',
        isManager: false,
      })
    );

    const fetchMock = vi.fn((url: string) => {
      if (url === '/api/auth/profile' || url === '/api/auth/refresh') {
        return Promise.resolve(new Response(JSON.stringify({ message: 'Unauthorized' }), { status: 401 }));
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderHeaderWithSession();

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: 'Join the Union' })).toBeInTheDocument();
  });
});
