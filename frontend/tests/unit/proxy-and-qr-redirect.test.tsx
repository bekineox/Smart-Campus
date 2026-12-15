import { NextRequest } from 'next/server';
import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { proxy } from '@/proxy';
import ReportIssueQrRedirectPage from '@/app/report-issue/page';

const fetchMock = vi.fn();
const replaceMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: replaceMock }),
  useSearchParams: () =>
    new URLSearchParams(
      'building=Science+Building&room=Lab+204&assetId=ASSET-SCI-204&category=CLASSROOM'
    ),
}));

vi.mock('@/lib/api', () => ({
  fetchWithAuth: (...args: unknown[]) => fetchMock(...args),
}));

describe('QR & Proxy unauthenticated redirect preservation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('proxy preserves portal pathname and QR query parameters in /login?redirect=...', async () => {
    const req = new NextRequest(
      'http://localhost:3000/student/report-issue?assetId=ASSET-SCI-204&building=Science+Building'
    );
    const res = await proxy(req);

    expect(res.status).toBe(307);
    const location = res.headers.get('location');
    expect(location).toBe(
      'http://localhost:3000/login?redirect=%2Fstudent%2Freport-issue%3FassetId%3DASSET-SCI-204%26building%3DScience%2BBuilding'
    );
  });

  it('ReportIssueQrRedirectPage preserves scanned QR params in /login?redirect=... when unauthenticated', async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ message: 'Unauthorized' }), { status: 401 }));

    render(<ReportIssueQrRedirectPage />);

    const expectedQrTarget =
      '/report-issue?building=Science+Building&room=Lab+204&assetId=ASSET-SCI-204&category=CLASSROOM';

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith(
        `/login?redirect=${encodeURIComponent(expectedQrTarget)}`
      );
    });
  });

  it('ReportIssueQrRedirectPage also preserves QR params if profile request throws', async () => {
    fetchMock.mockRejectedValueOnce(new Error('Network error'));

    render(<ReportIssueQrRedirectPage />);

    const expectedQrTarget =
      '/report-issue?building=Science+Building&room=Lab+204&assetId=ASSET-SCI-204&category=CLASSROOM';

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith(
        `/login?redirect=${encodeURIComponent(expectedQrTarget)}`
      );
    });
  });
});
