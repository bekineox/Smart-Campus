import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { VerifiedImpactFeed, type VerifiedFixItem } from '@/features/dashboard/components/VerifiedImpactFeed';

const sampleFix: VerifiedFixItem = {
  id: 'fix-1',
  title: 'Main Library 3rd Floor AC Leak Fixed',
  category: 'ELECTRICITY',
  location: 'Main Library, 3rd Floor',
  createdAt: new Date('2026-11-25T08:00:00Z').toISOString(),
  updatedAt: new Date('2026-11-27T10:00:00Z').toISOString(),
  beforeImageUrl: 'https://res.cloudinary.com/demo/before.jpg',
  afterImageUrl: 'https://res.cloudinary.com/demo/after.jpg',
  affectedStudentsCount: 28,
  rating: 5,
  resolutionFeedback: 'Works smoothly again!',
  departmentName: 'Electrical',
  reporterDisplayName: 'Abebe K.',
};

describe('VerifiedImpactFeed', () => {
  it('renders before and after proof comparison and switches view modes', () => {
    render(
      <VerifiedImpactFeed
        items={[sampleFix]}
        awaitingVerification={[{ id: 'ver-1', title: 'Dormitory pipe fixed' }]}
      />
    );

    expect(screen.getByText('You Spoke, We Fixed')).toBeInTheDocument();
    expect(screen.getByText('Main Library 3rd Floor AC Leak Fixed')).toBeInTheDocument();
    expect(screen.getByText('28 helped')).toBeInTheDocument();
    expect(screen.getByText('5/5')).toBeInTheDocument();
    expect(screen.getByText('1 fix awaiting your verification')).toBeInTheDocument();

    // Default split mode renders both Before and After images
    expect(screen.getByAltText('Before repair: Main Library 3rd Floor AC Leak Fixed')).toBeInTheDocument();
    expect(screen.getByAltText('After repair: Main Library 3rd Floor AC Leak Fixed')).toBeInTheDocument();

    // Toggle to After-only mode
    fireEvent.click(screen.getByRole('button', { name: 'after' }));
    expect(screen.queryByAltText('Before repair: Main Library 3rd Floor AC Leak Fixed')).not.toBeInTheDocument();
    expect(screen.getByAltText('After repair: Main Library 3rd Floor AC Leak Fixed')).toBeInTheDocument();
  });

  it('renders clean empty state when no resolved items exist yet', () => {
    render(<VerifiedImpactFeed items={[]} />);
    expect(screen.getByText(/Completed repairs with before\/after photos/i)).toBeInTheDocument();
  });
});
