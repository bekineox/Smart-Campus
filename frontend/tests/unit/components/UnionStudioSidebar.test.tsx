import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockUsePathname = vi.fn();
const mockUseSession = vi.fn();

vi.mock('next/navigation', () => ({
  usePathname: () => mockUsePathname(),
}));

vi.mock('@/components/providers/session-provider', () => ({
  useSession: () => mockUseSession(),
}));

vi.mock('@/components/layout/sidebar-context', () => ({
  useSidebar: () => ({
    collapsed: false,
    toggleCollapsed: vi.fn(),
    isMobile: false,
    mobileOpen: false,
    setMobileOpen: vi.fn(),
  }),
  SIDEBAR_WIDTH: 256,
  SIDEBAR_COLLAPSED_WIDTH: 68,
}));

vi.mock('@/lib/api', () => ({
  logout: vi.fn(),
}));

import Sidebar from '@/components/layout/sidebar';

describe('Sidebar in Union Studio', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders grouped editorial navigation and View Public Site footer link for UNION_PRESIDENT', () => {
    mockUsePathname.mockReturnValue('/union-studio/news');
    mockUseSession.mockReturnValue({
      user: {
        id: 'union-1',
        name: 'Union President',
        email: 'union@amu.edu.et',
        role: 'UNION_PRESIDENT',
      },
      role: 'UNION_PRESIDENT',
      isManager: false,
    });

    render(<Sidebar />);

    expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Public Pages' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Content & Media' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Community & Inbox' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute(
      'href',
      '/union-studio/pages/home'
    );
    expect(screen.getByRole('link', { name: 'Activities' })).toHaveAttribute(
      'href',
      '/union-studio/pages/activities'
    );
    expect(screen.getByRole('link', { name: 'News' })).toHaveAttribute(
      'href',
      '/union-studio/pages/news'
    );
    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute(
      'href',
      '/union-studio/pages/about'
    );
    expect(screen.getByRole('link', { name: /Newsroom Dispatch/i })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(screen.getByRole('link', { name: /View Public Site/i })).toHaveAttribute('href', '/');

    fireEvent.click(screen.getByRole('button', { name: /Community/i }));
    expect(screen.getByRole('link', { name: /Clubs & Organizations/i })).toHaveAttribute(
      'href',
      '/union-studio/pages/community/clubs'
    );
    expect(screen.getByRole('link', { name: /Academic & Innovation/i })).toHaveAttribute(
      'href',
      '/union-studio/pages/community/academic'
    );
    expect(screen.getByRole('link', { name: /Culture, Arts & Sports/i })).toHaveAttribute(
      'href',
      '/union-studio/pages/community/culture'
    );

    fireEvent.click(screen.getByRole('button', { name: /Student Services/i }));
    expect(screen.getByRole('link', { name: /Report a Campus Issue/i })).toHaveAttribute(
      'href',
      '/union-studio/pages/services/report-issue'
    );
    expect(screen.getByRole('link', { name: /Track Reported Concerns/i })).toHaveAttribute(
      'href',
      '/union-studio/pages/services/track-concerns'
    );
    expect(screen.getByRole('link', { name: /Scholarships & Internships/i })).toHaveAttribute(
      'href',
      '/union-studio/pages/services/scholarships'
    );
  });

  it('auto-expands Student Services submenu when visiting a nested service customizer route', () => {
    mockUsePathname.mockReturnValue('/union-studio/pages/services/scholarships');
    mockUseSession.mockReturnValue({
      user: {
        id: 'union-1',
        name: 'Union President',
        email: 'union@amu.edu.et',
        role: 'UNION_PRESIDENT',
      },
      role: 'UNION_PRESIDENT',
      isManager: false,
    });

    render(<Sidebar />);

    expect(
      screen.getByRole('link', { name: /Scholarships & Internships/i })
    ).toHaveAttribute('aria-current', 'page');
  });

  it('shows Union Studio groups and Back to Admin Portal link when ADMIN visits /union-studio/*', () => {
    mockUsePathname.mockReturnValue('/union-studio/pages');
    mockUseSession.mockReturnValue({
      user: {
        id: 'admin-1',
        name: 'Campus Admin',
        email: 'admin@amu.edu.et',
        role: 'ADMIN',
      },
      role: 'ADMIN',
      isManager: false,
    });

    render(<Sidebar />);

    expect(screen.getByRole('link', { name: /Back to Admin Portal/i })).toHaveAttribute(
      'href',
      '/admin/dashboard'
    );
    expect(screen.getByRole('link', { name: /Pages & Photos/i })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });
});
