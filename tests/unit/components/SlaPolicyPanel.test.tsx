import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SlaPolicyPanel } from '@/features/routing/components/SlaPolicyPanel';

const mocks = vi.hoisted(() => ({
  fetchWithAuth: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('@/lib/api', () => ({
  fetchWithAuth: mocks.fetchWithAuth,
}));

vi.mock('@/components/providers/toast-provider', () => ({
  useToast: () => ({
    success: mocks.toastSuccess,
    error: mocks.toastError,
    info: vi.fn(),
  }),
}));

function renderWithQuery(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const SAMPLE_POLICY = {
  id: 'default',
  criticalHours: 4,
  highHours: 24,
  mediumHours: 72,
  lowHours: 168,
  verificationReminderHours: 48,
  autoCloseVerificationHours: 120,
  autoBumpPriorityOnSweep: true,
  lastSweepAt: null,
  lastSweepSummary: null,
  updatedAt: null,
  updatedBy: null,
};

describe('SlaPolicyPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads policy targets, saves updated SLA hours, and triggers watchdog sweep', async () => {
    mocks.fetchWithAuth
      .mockResolvedValueOnce({ ok: true, json: async () => SAMPLE_POLICY })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ...SAMPLE_POLICY, criticalHours: 2 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          escalatedCount: 3,
          verificationRemindedCount: 1,
          verificationAutoClosedCount: 2,
        }),
      })
      .mockResolvedValue({ ok: true, json: async () => ({ ...SAMPLE_POLICY, criticalHours: 2 }) });

    renderWithQuery(<SlaPolicyPanel />);

    const criticalInput = await screen.findByLabelText(/Critical Target/i);
    expect(criticalInput).toHaveValue(4);

    fireEvent.change(criticalInput, { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: /Save SLA Policy/i }));

    await waitFor(() => {
      expect(mocks.fetchWithAuth).toHaveBeenCalledWith(
        '/api/admin/sla-policy',
        expect.objectContaining({ method: 'PUT' })
      );
    });

    fireEvent.click(screen.getByRole('button', { name: /Run SLA Sweep/i }));

    await waitFor(() => {
      expect(mocks.fetchWithAuth).toHaveBeenCalledWith(
        '/api/admin/sla-policy/sweep',
        expect.objectContaining({ method: 'POST' })
      );
    });
  });

  it('displays inline validation error and disables Save when SLA hours are out of order', async () => {
    mocks.fetchWithAuth.mockResolvedValueOnce({ ok: true, json: async () => SAMPLE_POLICY });

    renderWithQuery(<SlaPolicyPanel />);

    const criticalInput = await screen.findByLabelText(/Critical Target/i);
    fireEvent.change(criticalInput, { target: { value: '40' } });

    expect(
      screen.getByText(/SLA targets must follow Critical <= High <= Medium <= Low/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Save SLA Policy/i })).toBeDisabled();
  });
});
