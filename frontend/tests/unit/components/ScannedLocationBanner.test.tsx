import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ScannedLocationBanner } from '@/features/issues/components/create/ScannedLocationBanner';
import type { QrScanContext } from '@/features/issues/utils/qr-location';

const sampleQr: QrScanContext = {
  building: 'Science Building',
  room: 'Lab 204',
  assetId: 'ASSET-SCI-204',
  assetLabel: 'Smart Projector',
  location: 'Science Building, Lab 204 [ASSET-SCI-204]',
  category: 'CLASSROOM',
  latitude: '9.034800',
  longitude: '38.762100',
  suggestedTitle: 'Smart Projector issue in Science Building',
  isPreFilled: true,
};

describe('ScannedLocationBanner', () => {
  it('shows pre-filled QR info, existing open tickets, repair history, and triggers support click', () => {
    const onSupportIssue = vi.fn();
    const onEditLocation = vi.fn();

    render(
      <ScannedLocationBanner
        qrContext={sampleQr}
        history={{
          openIssues: [
            {
              id: 'open-1',
              title: 'Projector flickering during lecture',
              category: 'CLASSROOM',
              status: 'ASSIGNED',
              priority: 'HIGH',
              location: 'Science Building, Lab 204',
              supportVotesCount: 7,
              affectedStudentsCount: 22,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              hasUpvoted: false,
            },
          ],
          recentResolved: [
            {
              id: 'res-1',
              title: 'Power outlet loose',
              category: 'CLASSROOM',
              status: 'RESOLVED',
              priority: 'MEDIUM',
              location: 'Science Building, Lab 204',
              supportVotesCount: 3,
              affectedStudentsCount: 8,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ],
          totalResolvedAtLocation: 1,
        }}
        onSupportIssue={onSupportIssue}
        onEditLocation={onEditLocation}
      />
    );

    expect(screen.getByText('QR Location Pre-Filled')).toBeInTheDocument();
    expect(screen.getByText('ASSET-SCI-204')).toBeInTheDocument();
    expect(screen.getByText('Projector flickering during lecture')).toBeInTheDocument();
    expect(screen.getByText(/Asset Repair History \(1 past fix\)/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Support \(\+1\)/i }));
    expect(onSupportIssue).toHaveBeenCalledWith('open-1');
  });
});
