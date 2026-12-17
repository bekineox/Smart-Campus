import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MobileTabBar } from '@/components/layout/mobile-tab-bar';
import { SidebarProvider } from '@/components/layout/sidebar-context';
import { SessionProvider } from '@/components/providers/session-provider';
import { IssueActions } from '@/features/issues/components/detail/IssueActions';

let currentPathname = '/student/dashboard';

vi.mock('next/navigation', () => ({
  usePathname: () => currentPathname,
}));

function installMatchMedia(matches: boolean) {
  const mql = {
    matches,
    media: '(max-width: 767px)',
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  };
  const matchMedia = vi.fn().mockReturnValue(mql);
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: matchMedia,
  });
  return matchMedia;
}

describe('Mobile touch-first navigation & action dock', () => {
  beforeEach(() => {
    currentPathname = '/student/dashboard';
    installMatchMedia(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders a student bottom tab bar with active state and primary destinations', async () => {
    render(
      <SidebarProvider>
        <SessionProvider
          initialUser={{
            id: 'stu-1',
            email: 'student@campus.edu',
            name: 'Student',
            role: 'STUDENT',
          }}
        >
          <MobileTabBar />
        </SessionProvider>
      </SidebarProvider>,
    );

    const nav = await screen.findByRole('navigation', {
      name: /student portal mobile navigation/i,
    });
    expect(within(nav).getByRole('link', { name: 'Home' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Report' })).toHaveAttribute(
      'href',
      '/student/report-issue',
    );
    expect(within(nav).getByRole('link', { name: 'Reports' })).toHaveAttribute(
      'href',
      '/student/my-reports',
    );
    expect(within(nav).queryByRole('button', { name: /more/i })).not.toBeInTheDocument();
  });

  it('renders a staff bottom tab bar with a More button to open the full navigation drawer', async () => {
    currentPathname = '/department/issues';
    render(
      <SidebarProvider>
        <SessionProvider
          initialUser={{
            id: 'staff-1',
            email: 'tech@campus.edu',
            name: 'Technician',
            role: 'STAFF',
          }}
        >
          <MobileTabBar />
        </SessionProvider>
      </SidebarProvider>,
    );

    const nav = await screen.findByRole('navigation', {
      name: /staff portal mobile navigation/i,
    });
    expect(within(nav).getByRole('link', { name: 'Queue' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      within(nav).getByRole('button', { name: /open more staff navigation/i }),
    ).toBeInTheDocument();
  });

  it('surfaces a sticky Start work / Mark resolved dock for technicians on issue detail', async () => {
    const onStatusChange = vi.fn();
    const { rerender } = render(
      <IssueActions
        status="ASSIGNED"
        permissions={{ canChangeStatus: true, canReject: true }}
        onStatusChange={onStatusChange}
      />,
    );

    const dock = await screen.findByRole('region', { name: 'Primary ticket actions' });
    fireEvent.click(within(dock).getByRole('button', { name: 'Start work' }));
    expect(onStatusChange).toHaveBeenCalledWith('IN_PROGRESS');

    onStatusChange.mockClear();
    rerender(
      <IssueActions
        status="IN_PROGRESS"
        permissions={{ canChangeStatus: true, canReject: true }}
        hasPhoto
        onStatusChange={onStatusChange}
      />,
    );

    fireEvent.click(within(dock).getByRole('button', { name: 'Mark resolved' }));
    expect(
      within(dock).getByText('Pre-Verification Completion Summary'),
    ).toBeInTheDocument();

    fireEvent.click(
      within(dock).getByRole('button', { name: /Save Summary & Mark Verification/i }),
    );
    expect(onStatusChange).toHaveBeenCalledWith('VERIFICATION', {
      rootCause: '',
      actionTaken: '',
      partsUsed: null,
      safetyTested: true,
    });
  });

  it('disables Mark resolved and explains the completion photo requirement when no after photo exists', async () => {
    render(
      <IssueActions
        status="IN_PROGRESS"
        permissions={{ canChangeStatus: true }}
        hasPhoto={false}
        onStatusChange={vi.fn()}
      />,
    );

    const dock = await screen.findByRole('region', { name: 'Primary ticket actions' });
    expect(within(dock).getByRole('button', { name: 'Mark resolved' })).toBeDisabled();
    expect(
      within(dock).getByText(/Upload completion photo before marking resolved/i),
    ).toBeInTheDocument();
  });
});
