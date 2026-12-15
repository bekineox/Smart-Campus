import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ActiveAdvisoryBanner } from '@/features/notifications/components/ActiveAdvisoryBanner';

const mocks = vi.hoisted(() => ({
  fetchWithAuth: vi.fn(),
}));

vi.mock('@/lib/api', () => ({
  fetchWithAuth: mocks.fetchWithAuth,
}));

function renderWithQuery(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('ActiveAdvisoryBanner', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders active pinned advisories and lets the viewer dismiss a banner', async () => {
    mocks.fetchWithAuth.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        advisories: [
          {
            id: 'adv-1',
            title: 'Main Library AC Shutdown',
            message: 'HVAC maintenance until 17:00 today.',
            audience: 'ALL',
            severity: 'MAINTENANCE',
            expiresAt: '2026-11-27T17:00:00.000Z',
            createdAt: '2026-11-27T10:00:00.000Z',
          },
        ],
      }),
    });

    renderWithQuery(<ActiveAdvisoryBanner />);

    await waitFor(() => {
      expect(screen.getByText('Main Library AC Shutdown')).toBeInTheDocument();
    });
    expect(screen.getByText('Planned Maintenance')).toBeInTheDocument();
    expect(screen.getByText('HVAC maintenance until 17:00 today.')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Dismiss Main Library AC Shutdown'));
    expect(screen.queryByText('Main Library AC Shutdown')).not.toBeInTheDocument();
  });
});
