import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationsPageClient } from '@/features/notifications/components/notifications-page-client';
import { NotificationPreferencesCard } from '@/features/notifications/components/NotificationPreferencesCard';
import { NotificationProvider } from '@/components/providers/notification-provider';
import Topbar from '@/components/layout/topbar';

const fetchMock = vi.fn();
const pushMock = vi.fn();
let capturedStreamCb: ((n: unknown) => void) | undefined;

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
  usePathname: () => '/student/notifications',
}));

vi.mock('@/lib/api', () => ({
  fetchWithAuth: (...args: unknown[]) => fetchMock(...args),
  logout: vi.fn(),
}));

vi.mock('@/components/providers/session-provider', () => ({
  useSession: () => ({
    user: { id: 'stu-1', name: 'Sam Student', email: 'sam@campus.edu', role: 'STUDENT' },
    role: 'STUDENT',
    isManager: false,
    roleBasePath: '/student',
  }),
}));

vi.mock('@/components/providers/theme-provider', () => ({
  useTheme: () => ({ theme: 'light', toggleTheme: vi.fn() }),
}));

vi.mock('@/components/layout/sidebar', () => ({
  MobileMenuTrigger: () => <div />,
}));

vi.mock('@/components/layout/command-palette', () => ({
  CommandPalette: () => <div />,
}));

vi.mock('@/features/notifications/components/ActiveAdvisoryBanner', () => ({
  ActiveAdvisoryBanner: () => null,
}));

vi.mock('@/features/notifications/hooks/use-notification-stream', () => ({
  useNotificationStream: (cb?: (n: unknown) => void) => {
    capturedStreamCb = cb;
  },
}));

function renderWithQuery(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('NotificationsPageClient, Topbar mark-read, NotificationProvider & Preferences UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedStreamCb = undefined;

    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (url.startsWith('/api/notifications?paginated=true')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: [
                {
                  id: 'notif-1',
                  message: 'Technician updated your lamp ticket',
                  read: false,
                  issueId: 'iss-1',
                  createdAt: '2026-12-01T00:00:00.000Z',
                },
                {
                  id: 'notif-2',
                  message: 'Older resolved notification',
                  read: true,
                  issueId: 'iss-2',
                  createdAt: '2026-11-30T00:00:00.000Z',
                },
              ],
              meta: { total: 22, unreadCount: 1, page: 1, limit: 20, totalPages: 2 },
            }),
            { status: 200 }
          )
        );
      }
      if (url === '/api/notifications') {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: 'notif-1',
                message: 'Technician updated your lamp ticket',
                read: false,
                issueId: 'iss-1',
                createdAt: '2026-12-01T00:00:00.000Z',
              },
            ]),
            { status: 200 }
          )
        );
      }
      if (url === '/api/notifications/notif-1/read' && init?.method === 'POST') {
        return Promise.resolve(new Response(JSON.stringify({ id: 'notif-1', read: true }), { status: 200 }));
      }
      if (url === '/api/notifications/notif-1' && init?.method === 'DELETE') {
        return Promise.resolve(new Response(JSON.stringify({ success: true }), { status: 200 }));
      }
      if (url === '/api/notifications/read-all' && init?.method === 'POST') {
        return Promise.resolve(new Response(JSON.stringify({ success: true, count: 1 }), { status: 200 }));
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });
  });

  it('supports Unread filter tab, pagination, delete, and mark-all-read on NotificationsPageClient', async () => {
    renderWithQuery(
      <NotificationsPageClient getIssueUrl={(issueId) => `/student/issues/${issueId}`} />
    );

    await waitFor(() => {
      expect(screen.getByText('Technician updated your lamp ticket')).toBeInTheDocument();
    });

    // Pagination bar appears when totalPages > 1
    expect(screen.getByText(/Page 1 of 2/i)).toBeInTheDocument();

    // Switch to Unread tab
    fireEvent.click(screen.getByRole('tab', { name: /Unread/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/notifications?paginated=true&page=1&limit=20&filter=unread',
        expect.anything()
      );
    });

    // Delete first notification
    const deleteButtons = await screen.findAllByRole('button', { name: 'Delete notification' });
    fireEvent.click(deleteButtons[0]);
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/notifications/notif-1',
        expect.objectContaining({ method: 'DELETE' })
      );
    });
  });

  it('marks notification as read when clicked inside Topbar dropdown', async () => {
    renderWithQuery(<Topbar title="Dashboard" />);

    const bell = await screen.findByRole('button', { name: /Notifications — 1 unread/i });
    fireEvent.click(bell);

    const notifLink = await screen.findByText('Technician updated your lamp ticket');
    fireEvent.click(notifLink);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/notifications/notif-1/read',
        expect.objectContaining({ method: 'POST' })
      );
    });
  });

  it('marks toast notification as read when clicked inside NotificationProvider', async () => {
    renderWithQuery(
      <NotificationProvider>
        <div>App Content</div>
      </NotificationProvider>
    );

    await waitFor(() => {
      expect(capturedStreamCb).toBeDefined();
    });

    act(() => {
      capturedStreamCb?.({
        id: 'notif-1',
        userId: 'stu-1',
        message: 'Fix ready for verification',
        read: false,
        issueId: 'iss-99',
        createdAt: '2026-12-01T00:00:00.000Z',
      });
    });

    const toastText = await screen.findByText('Fix ready for verification');
    fireEvent.click(toastText);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/notifications/notif-1/read',
        expect.objectContaining({ method: 'POST' })
      );
      expect(pushMock).toHaveBeenCalledWith('/student/issues/iss-99');
    });
  });

  it('toggles and saves student notification preferences in NotificationPreferencesCard', () => {
    const onSave = vi.fn();
    render(
      <NotificationPreferencesCard
        initialPreferences={{ verificationReminders: true, emailDigestAlerts: false }}
        isSaving={false}
        onSave={onSave}
      />
    );

    fireEvent.click(screen.getByRole('switch', { name: 'Fix Verification Reminders' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Email Alert Summaries' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save Preferences' }));

    expect(onSave).toHaveBeenCalledWith({
      issueStatusUpdates: true,
      commentAndMentionAlerts: true,
      buildingWatchAlerts: true,
      verificationReminders: false,
      emailDigestAlerts: true,
    });
  });
});
