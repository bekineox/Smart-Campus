import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CommandPalette } from '@/components/layout/command-palette';

const pushMock = vi.fn();
const fetchWithAuthMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock('@/lib/api', () => ({
  fetchWithAuth: (...args: unknown[]) => fetchWithAuthMock(...args),
  logout: vi.fn(),
}));

vi.mock('@/components/providers/session-provider', () => ({
  useSession: () => ({
    role: 'ADMIN',
    isManager: false,
    roleBasePath: '/admin',
  }),
}));

vi.mock('@/components/providers/theme-provider', () => ({
  useTheme: () => ({ theme: 'light', toggleTheme: vi.fn() }),
}));

vi.mock('@/features/issues/hooks/use-campus-assets', () => ({
  useCampusAssets: () => ({
    assets: [
      {
        assetId: 'ASSET-SCI-204',
        building: 'Science Building',
        room: 'Lab 204',
        assetLabel: 'Projector',
        category: 'CLASSROOM',
      },
    ],
  }),
}));

describe('CommandPalette live ticket and asset search', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchWithAuthMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          data: [
            {
              id: 'iss-999',
              title: 'Science lab chiller alarm',
              category: 'LAB',
              location: 'Science Building',
              status: 'IN_PROGRESS',
            },
          ],
          meta: { total: 1, page: 1, limit: 5, totalPages: 1 },
        }),
        { status: 200 }
      )
    );
  });

  it('searches live issues and campus QR assets and navigates on selection', async () => {
    render(<CommandPalette />);

    fireEvent.click(screen.getByRole('button', { name: /Open quick navigation/i }));

    const input = await screen.findByLabelText(/Search navigation, tickets, and campus assets/i);
    fireEvent.change(input, { target: { value: 'Science' } });

    await act(async () => {
      await new Promise((r) => setTimeout(r, 260));
    });

    await waitFor(() => {
      expect(screen.getByText(/Science lab chiller alarm/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/ASSET-SCI-204 · Science Building/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText(/Science lab chiller alarm/i));
    expect(pushMock).toHaveBeenCalledWith('/admin/issues/iss-999');
  });
});
