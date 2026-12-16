import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionProvider, useSession } from '@/components/providers/session-provider';

const enforceServerDepartmentManagerMock = vi.fn();

vi.mock('@/lib/server-auth', () => ({
  enforceServerDepartmentManager: (...args: unknown[]) =>
    enforceServerDepartmentManagerMock(...args),
}));

vi.mock('@/features/departments/components/DepartmentTeamWorkspace', () => ({
  DepartmentTeamWorkspace: () => <div data-testid="team-workspace" />,
}));

import DepartmentTeamPage from '@/app/(portal)/department/team/page';

function SessionProbe() {
  const { roleBasePath, isManager, checkPermission } = useSession();
  return (
    <div>
      <span data-testid="base-path">{roleBasePath}</span>
      <span data-testid="is-manager">{String(isManager)}</span>
      <span data-testid="team-manage">{String(checkPermission('team:manage'))}</span>
      <span data-testid="preventive-manage">{String(checkPermission('preventive:manage'))}</span>
      <span data-testid="union-cms">{String(checkPermission('union:cms'))}</span>
    </div>
  );
}

function setStoredSession(user: Record<string, unknown>) {
  localStorage.setItem('smartCampusUser', JSON.stringify(user));
  window.dispatchEvent(new StorageEvent('storage', { key: 'smartCampusUser' }));
}

describe('SessionProvider & DepartmentTeamPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('passes isManager to hasPermission in SessionProvider.checkPermission', () => {
    setStoredSession({
      id: 'mgr-1',
      email: 'mgr@amu.edu.et',
      name: 'Manager Staff',
      role: 'STAFF',
      isManager: true,
      departmentId: 'dept-1',
    });

    const { rerender } = render(
      <SessionProvider>
        <SessionProbe />
      </SessionProvider>
    );

    expect(screen.getByTestId('base-path').textContent).toBe('/department');
    expect(screen.getByTestId('is-manager').textContent).toBe('true');
    expect(screen.getByTestId('team-manage').textContent).toBe('true');
    expect(screen.getByTestId('preventive-manage').textContent).toBe('true');

    act(() => {
      setStoredSession({
        id: 'tech-1',
        email: 'tech@amu.edu.et',
        name: 'Tech Staff',
        role: 'STAFF',
        isManager: false,
        departmentId: 'dept-1',
      });
    });
    rerender(
      <SessionProvider>
        <SessionProbe />
      </SessionProvider>
    );

    expect(screen.getByTestId('is-manager').textContent).toBe('false');
    expect(screen.getByTestId('team-manage').textContent).toBe('false');
    expect(screen.getByTestId('preventive-manage').textContent).toBe('false');
  });

  it('maps UNION_PRESIDENT roleBasePath to /union-studio', () => {
    setStoredSession({
      id: 'union-1',
      email: 'union@amu.edu.et',
      name: 'Union President',
      role: 'UNION_PRESIDENT',
      isManager: false,
    });

    render(
      <SessionProvider>
        <SessionProbe />
      </SessionProvider>
    );

    expect(screen.getByTestId('base-path').textContent).toBe('/union-studio');
    expect(screen.getByTestId('union-cms').textContent).toBe('true');
    expect(screen.getByTestId('team-manage').textContent).toBe('false');
  });

  it('enforces enforceServerDepartmentManager before rendering DepartmentTeamWorkspace', async () => {
    enforceServerDepartmentManagerMock.mockRejectedValueOnce(
      new Error('NEXT_REDIRECT:/department/dashboard')
    );

    await expect(DepartmentTeamPage()).rejects.toThrow(
      'NEXT_REDIRECT:/department/dashboard'
    );
    expect(enforceServerDepartmentManagerMock).toHaveBeenCalledTimes(1);

    enforceServerDepartmentManagerMock.mockResolvedValueOnce(undefined);
    const element = await DepartmentTeamPage();
    render(element);
    expect(screen.getByTestId('team-workspace')).toBeTruthy();
  });
});
