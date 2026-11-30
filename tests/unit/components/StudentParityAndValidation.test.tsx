import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MyReportsPage from '@/app/(portal)/student/my-reports/page';
import { NeedsVerificationBanner } from '@/features/issues/components/student-detail/NeedsVerificationBanner';
import { CreateIssueDetailsStep } from '@/features/issues/components/create/CreateIssueDetailsStep';
import { QuickReportExpressCard } from '@/features/issues/components/create/QuickReportExpressCard';
import { GeneralTab } from '@/app/(portal)/student/profile/_components/GeneralTab';
import { SavedCampusZonesPicker } from '@/features/issues/components/SavedCampusZonesPicker';
import { useCreateIssue } from '@/features/issues/hooks/useCreateIssue';

const fetchMock = vi.fn();
const pushMock = vi.fn();
let currentSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
  usePathname: () => '/student/my-reports',
  useSearchParams: () => currentSearchParams,
}));

vi.mock('@/lib/api', () => ({
  fetchWithAuth: (...args: unknown[]) => fetchMock(...args),
}));

vi.mock('@/components/layout/topbar', () => ({
  default: () => <div data-testid="topbar" />,
}));

vi.mock('@/features/issues/hooks/use-issue-categories', () => ({
  useIssueCategories: () => ({
    allCategories: [
      { value: 'WATER', label: 'Water', emoji: '💧', prefix: 'WTR', isOperational: true, isCore: true, isReportable: true },
      { value: 'DORMITORY', label: 'Dormitory', emoji: '🛏️', prefix: 'DRM', isOperational: true, isCore: true, isReportable: true },
    ],
    reportableCategories: [
      { value: 'WATER', label: 'Water', emoji: '💧', prefix: 'WTR', isOperational: true, isCore: true, isReportable: true },
      { value: 'DORMITORY', label: 'Dormitory', emoji: '🛏️', prefix: 'DRM', isOperational: true, isCore: true, isReportable: true },
    ],
    isLoading: false,
  }),
}));

function renderWithQuery(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('UI parity, validation, state sync, and cleanup checks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentSearchParams = new URLSearchParams();
  });

  it('MyReports does not flash "No reports yet" while profile is loading and renders filter bar + resets page on tab change', async () => {
    let resolveProfile!: (res: Response) => void;
    const profilePromise = new Promise<Response>((resolve) => {
      resolveProfile = resolve;
    });

    const sampleIssues = Array.from({ length: 22 }, (_, i) => ({
      id: `iss-${i + 1}`,
      title: `Issue #${i + 1}`,
      description: 'Water drip in hallway',
      category: 'WATER',
      status: i === 0 ? 'VERIFICATION' : 'REPORTED',
      priority: 'MEDIUM',
      location: 'Dormitory Block A',
      authorId: 'stu-1',
      affectedStudentsCount: 2,
      supportVotesCount: 1,
      createdAt: new Date(Date.now() - i * 60_000).toISOString(),
      updatedAt: new Date().toISOString(),
      assignedDepartment: { name: 'Water' },
    }));

    fetchMock.mockImplementation((url: string) => {
      if (url === '/api/auth/profile') return profilePromise;
      if (url.startsWith('/api/issues')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: sampleIssues,
              meta: { total: 22, page: 1, limit: 100, totalPages: 1 },
            }),
            { status: 200 }
          )
        );
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });

    renderWithQuery(<MyReportsPage />);

    // While profile is pending, must NOT show premature "No reports yet"
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/auth/profile', { credentials: 'include' });
    });
    expect(screen.queryByText('No reports yet')).not.toBeInTheDocument();

    // Resolve profile -> reports & IssueFilterBar appear
    await act(async () => {
      resolveProfile(new Response(JSON.stringify({ id: 'stu-1', role: 'STUDENT' }), { status: 200 }));
    });

    await waitFor(() => {
      expect(screen.getByText('Issue #2')).toBeInTheDocument();
    });
    expect(screen.getByPlaceholderText(/Search/i)).toBeInTheDocument();

    // Advance to page 2 -> switching tab must reset back to page 1 so items are visible
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => {
      expect(screen.getByText('Issue #21')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('tab', { name: /Needs Your Verification/i }));
    await waitFor(() => {
      expect(screen.getAllByText('Issue #1').length).toBeGreaterThanOrEqual(2);
    });
  });

  it('NeedsVerificationBanner sends optional resolutionFeedback with verification approval', async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    renderWithQuery(
      <NeedsVerificationBanner
        items={[
          {
            id: 'iss-verify-1',
            title: 'Leak fixed',
            category: 'WATER',
            location: 'Science Building',
          },
        ]}
      />
    );

    fireEvent.change(screen.getByLabelText('Satisfaction feedback for Leak fixed'), {
      target: { value: 'Fast clean repair' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Verify Fixed/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/issues/iss-verify-1/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resolved: true,
          rating: 5,
          feedback: 'Fast clean repair',
        }),
      });
    });
  });

  it('enforces title maxLength={100}, supported image MIME accept, and file pre-validation in useCreateIssue', () => {
    renderWithQuery(
      <CreateIssueDetailsStep
        title="Test title"
        setTitle={vi.fn()}
        description="Test description"
        setDescription={vi.fn()}
        category="DORMITORY"
        setCategory={vi.fn()}
      />
    );
    expect(screen.getByPlaceholderText(/Broken AC in Library/i)).toHaveAttribute('maxLength', '100');

    const { container } = renderWithQuery(
      <QuickReportExpressCard
        qrContext={null}
        category="DORMITORY"
        setCategory={vi.fn()}
        title=""
        setTitle={vi.fn()}
        description=""
        setDescription={vi.fn()}
        location="Dormitory Block A"
        setLocation={vi.fn()}
        priority="MEDIUM"
        setPriority={vi.fn()}
        selectedSymptomId={null}
        onApplySymptom={vi.fn()}
        selectedFiles={[]}
        handleFileChange={vi.fn()}
        removeFile={vi.fn()}
        error=""
        isSubmitting={false}
        onOpenScanner={vi.fn()}
        onSubmit={vi.fn()}
        onSwitchToFullForm={vi.fn()}
      />
    );
    const fileInputs = Array.from(container.querySelectorAll('input[type="file"]'));
    expect(fileInputs).toHaveLength(2);
    for (const input of fileInputs) {
      expect(input).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp,image/gif');
    }

    const client = new QueryClient();
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useCreateIssue(), { wrapper });

    const heicFile = new File(['fake'], 'photo.heic', { type: 'image/heic' });
    act(() => {
      result.current.actions.handleFileChange({
        target: { files: [heicFile], value: 'photo.heic' },
      } as unknown as React.ChangeEvent<HTMLInputElement>);
    });

    expect(result.current.state.selectedFiles).toHaveLength(0);
    expect(result.current.state.error).toMatch(/JPEG, PNG, WebP, or GIF/i);
  });

  it('syncs GeneralTab editName and SavedCampusZonesPicker draftZones on prop updates and avoids fake STU ID', () => {
    const baseProfile = {
      id: 'user-uuid-999',
      email: 'alex@campus.edu',
      name: 'Old Name',
      role: 'STUDENT' as const,
      savedZones: ['Dormitory Block A'],
    };

    const { rerender } = render(
      <GeneralTab
        profile={baseProfile}
        handleSaveProfile={vi.fn()}
        isUpdating={false}
        accountId="user-uuid-999"
        reputationPoints={10}
        reportsSubmitted={1}
        reportsResolved={0}
        upvotesReceived={0}
        myIssues={[]}
        router={{ push: vi.fn() } as unknown as ReturnType<typeof import('next/navigation').useRouter>}
      />
    );

    expect(screen.getByDisplayValue('Old Name')).toBeInTheDocument();
    expect(screen.getByText('Account Reference')).toBeInTheDocument();
    expect(screen.queryByText(/^STU-/)).not.toBeInTheDocument();

    rerender(
      <GeneralTab
        profile={{ ...baseProfile, name: 'Updated Name' }}
        handleSaveProfile={vi.fn()}
        isUpdating={false}
        accountId="user-uuid-999"
        reputationPoints={10}
        reportsSubmitted={1}
        reportsResolved={0}
        upvotesReceived={0}
        myIssues={[]}
        router={{ push: vi.fn() } as unknown as ReturnType<typeof import('next/navigation').useRouter>}
      />
    );
    expect(screen.getByDisplayValue('Updated Name')).toBeInTheDocument();

    const picker = render(
      <SavedCampusZonesPicker
        savedZones={['Dormitory Block A']}
        onChangeZones={vi.fn()}
        submitLabel="Save Pinned Buildings"
      />
    );
    expect(picker.getByText('Pinned 1/3 buildings')).toBeInTheDocument();

    picker.rerender(
      <SavedCampusZonesPicker
        savedZones={['Dormitory Block A', 'Science Building']}
        onChangeZones={vi.fn()}
        submitLabel="Save Pinned Buildings"
      />
    );
    expect(picker.getByText('Pinned 2/3 buildings')).toBeInTheDocument();
  });
});
