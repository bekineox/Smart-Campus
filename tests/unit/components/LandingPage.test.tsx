import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { LandingPage } from '@/features/landing/LandingPage';

beforeAll(() => {
  if (typeof globalThis.IntersectionObserver === 'undefined') {
    globalThis.IntersectionObserver = class IntersectionObserver {
      readonly root = null;
      readonly rootMargin = '';
      readonly thresholds = [];
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    } as unknown as typeof IntersectionObserver;
  }
});

describe('LandingPage (Stitch Design + Interactive Animations)', () => {
  it('renders hero, interactive campus map markers, and spatial controls', () => {
    render(<LandingPage />);

    expect(
      screen.getByRole('heading', { name: /Turn campus problems into progress\./i })
    ).toBeInTheDocument();
    expect(screen.getByText('Campus Activity Map')).toBeInTheDocument();
    expect(screen.getByText('Campus Activity Summary')).toBeInTheDocument();

    // Click Sports Pavilion urgent marker and verify spotlight updates
    const sportsPin = screen.getByRole('button', {
      name: /Sports Pavilion: Gym locker room lighting \(Urgent\)/i,
    });
    fireEvent.click(sportsPin);

    expect(
      screen.getByText(/Emergency circuit inspection dispatched to west locker wing\./i)
    ).toBeInTheDocument();
    expect(screen.getByText('65 Students')).toBeInTheDocument();

    // Spatial zoom and recenter controls
    fireEvent.click(screen.getByRole('button', { name: /Zoom in campus map/i }));
    fireEvent.click(screen.getByRole('button', { name: /Recenter campus map/i }));
    expect(
      screen.getByText(/Water & Sanitation crew regulating main riser pressure/i)
    ).toBeInTheDocument();
  });

  it('supports interactive 4-step issue lifecycle stepper and student verification demo', () => {
    render(<LandingPage />);

    expect(screen.getByText('TICKET #2025-08412')).toBeInTheDocument();
    expect(screen.getByText('Water pressure is low in Dormitory A')).toBeInTheDocument();

    // Switch lifecycle step to Resolved (Step 4)
    const lifecycleGroup = screen.getByRole('group', {
      name: /Interactive issue resolution stages/i,
    });
    const stepButtons = lifecycleGroup.querySelectorAll('button');
    fireEvent.click(stepButtons[3]);

    expect(screen.getByText('Verified & Resolved')).toBeInTheDocument();

    // Click "Verify resolution" in Student Portal preview
    const verifyBtn = screen.getByRole('button', { name: /Verify resolution/i });
    fireEvent.click(verifyBtn);
    expect(screen.getByRole('button', { name: /Reset demo/i })).toBeInTheDocument();
  });

  it('filters Campus Issue Board by search input and category pills', () => {
    render(<LandingPage />);

    expect(
      screen.getByText('Low water pressure in 4th floor showers')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Lecture Hall projector flickering')
    ).toBeInTheDocument();

    // Filter by Dining pill
    fireEvent.click(screen.getByRole('button', { name: 'Dining' }));
    expect(
      screen.getByText('Dining Hall east entrance door sensor delay')
    ).toBeInTheDocument();

    // Reset to All areas and search by text
    fireEvent.click(screen.getByRole('button', { name: 'All areas' }));
    const searchInput = screen.getByLabelText(
      /Search campus issues, buildings, or facilities/i
    );
    fireEvent.change(searchInput, { target: { value: 'projector' } });

    expect(
      screen.getByText('Lecture Hall projector flickering')
    ).toBeInTheDocument();
  });
});
