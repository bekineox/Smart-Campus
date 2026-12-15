import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  AuditLogsExplorer,
  buildAuditDiffRows,
  getTargetHref,
} from '@/features/audit/components/AuditLogsExplorer';

const mocks = vi.hoisted(() => ({
  fetchWithAuth: vi.fn(),
  downloadCsv: vi.fn(),
}));

vi.mock('@/lib/api', () => ({
  fetchWithAuth: mocks.fetchWithAuth,
}));

vi.mock('@/lib/csv', () => ({
  downloadCsv: mocks.downloadCsv,
  getCsvDateStamp: () => '2026-11-27',
}));

vi.mock('@/components/layout/topbar', () => ({
  default: () => <div data-testid="topbar" />,
}));

function renderWithQuery(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('AuditLogsExplorer & diff builder', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('builds structured before/after diff rows cleanly', () => {
    const rows = buildAuditDiffRows({
      before: { status: 'REPORTED', helperStaffIds: [] },
      after: { status: 'ASSIGNED', helperStaffIds: ['tech-2'] },
    });

    expect(rows).toEqual([
      { key: 'status', label: 'Status', before: 'REPORTED', after: 'ASSIGNED', changed: true },
      {
        key: 'helperStaffIds',
        label: 'Assisting Crew IDs',
        before: 'None (0)',
        after: 'tech-2',
        changed: true,
      },
    ]);
  });

  it('renders audit entries, expands diff table, and disables CSV export when empty', async () => {
    mocks.fetchWithAuth.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        logs: [],
        totalCount: 0,
        facets: { actions: [], targetTypes: [] },
      }),
    });

    const { unmount } = renderWithQuery(<AuditLogsExplorer />);

    await waitFor(() => {
      expect(screen.getByText('No audit events match your filters')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Export Compliance CSV/i })).toBeDisabled();
    expect(mocks.downloadCsv).not.toHaveBeenCalled();

    unmount();

    mocks.fetchWithAuth.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        logs: [
          {
            id: 'log-1',
            actorId: 'admin-1',
            action: 'admin.issue.update',
            targetType: 'Issue',
            targetId: '11111111-1111-4111-8111-111111111111',
            metadata: {
              title: 'Main Library AC Leak',
              before: { status: 'REPORTED', priority: 'LOW' },
              after: { status: 'ASSIGNED', priority: 'HIGH' },
            },
            ipAddress: '127.0.0.1',
            userAgent: 'Vitest',
            createdAt: new Date().toISOString(),
            actor: { id: 'admin-1', name: 'Alice Admin', email: 'alice@campus.edu', role: 'ADMIN' },
          },
        ],
        totalCount: 1,
        facets: { actions: ['admin.issue.update'], targetTypes: ['Issue'] },
      }),
    });
    mocks.downloadCsv.mockReturnValue(true);

    renderWithQuery(<AuditLogsExplorer />);

    await waitFor(() => {
      expect(screen.getByText('Main Library AC Leak')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Inspect Diff/i }));
    expect(screen.getByText('REPORTED')).toBeInTheDocument();
    expect(screen.getByText('ASSIGNED')).toBeInTheDocument();

    const exportBtn = screen.getByRole('button', { name: /Export Compliance CSV/i });
    expect(exportBtn).toBeEnabled();
    fireEvent.click(exportBtn);
    expect(mocks.downloadCsv).toHaveBeenCalledTimes(1);
  });

  it('filters audit logs by actorId when an actor is selected', async () => {
    mocks.fetchWithAuth.mockResolvedValue({
      ok: true,
      json: async () => ({
        logs: [],
        totalCount: 0,
        facets: {
          actions: ['admin.issue.update'],
          targetTypes: ['Issue'],
          actors: [
            { id: 'admin-1', name: 'Alice Admin', email: 'alice@campus.edu', role: 'ADMIN' },
          ],
        },
      }),
    });

    renderWithQuery(<AuditLogsExplorer />);

    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'Alice Admin (ADMIN)' })).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Filter by actor'), {
      target: { value: 'admin-1' },
    });

    await waitFor(() => {
      expect(mocks.fetchWithAuth).toHaveBeenCalledWith(
        expect.stringContaining('actorId=admin-1')
      );
    });
  });

  it('resolves deep links for User, CampusAdvisory, CategoryRoutingRule, SlaPolicy, and CampusAsset', () => {
    expect(getTargetHref('Issue', 'iss-1')).toBe('/admin/issues/iss-1');
    expect(getTargetHref('Department', 'dept-1')).toBe('/admin/departments/dept-1');
    expect(getTargetHref('PreventiveSchedule', 'pm-1')).toBe('/admin/preventive');
    expect(getTargetHref('User', 'usr-1')).toBe('/admin/users?search=usr-1');
    expect(getTargetHref('CampusAdvisory', 'adv-1')).toBe('/admin/announcements');
    expect(getTargetHref('CategoryRoutingRule', 'rule-1')).toBe('/admin/assignments?tab=rules');
    expect(getTargetHref('SlaPolicy', 'default')).toBe('/admin/assignments?tab=sla-policy');
    expect(getTargetHref('CampusAsset', 'ENG-302')).toBe('/admin/qr-stickers?assetId=ENG-302');
    expect(getTargetHref('SystemConfig', 'default')).toBe('/admin/profile');
  });
});
