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

describe('LandingPage (Student Union Hub + Campus Care Showcase)', () => {
  it('renders Student Union hero, 4 quick actions, Live Campus Pulse, and Core Union Pillars', () => {
    render(<LandingPage />);

    expect(
      screen.getByRole('heading', {
        name: /Your Student Union, campus life, and student voice in one place\./i,
      })
    ).toBeInTheDocument();

    // 4 Quick Actions
    expect(screen.getByRole('link', { name: /Explore Events/i })).toHaveAttribute('href', '#events');
    expect(screen.getByRole('link', { name: /Join a Club/i })).toHaveAttribute('href', '#clubs');
    expect(screen.getByRole('link', { name: /Voice an Idea/i })).toHaveAttribute(
      'href',
      '#student-voice'
    );
    expect(
      screen.getAllByRole('link', { name: /Report a Campus Issue/i })[0]
    ).toHaveAttribute('href', '/student/report-issue');

    // Live Campus Pulse & Core Pillars
    expect(
      screen.getByRole('heading', { name: /Live Campus Pulse & Announcements/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText('Events & Activities').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Clubs & Societies').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Student Voice').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Campus Care').length).toBeGreaterThanOrEqual(1);

    // Meet Your Union Reps & Resources
    expect(
      screen.getByRole('heading', { name: /Elected student representatives working for you\./i })
    ).toBeInTheDocument();
    expect(screen.getByText('Union Constitution & Bylaws')).toBeInTheDocument();
  });

  it('supports interactive Events RSVP, Clubs search/filter, and Student Voice polls & petitions', () => {
    render(<LandingPage />);

    // RSVP toggle on first event
    const rsvpButtons = screen.getAllByRole('button', { name: /RSVP to Event/i });
    fireEvent.click(rsvpButtons[0]);
    expect(screen.getByRole('button', { name: /RSVP Saved/i })).toBeInTheDocument();

    // Filter clubs by category & search
    fireEvent.click(screen.getByRole('button', { name: 'Technology' }));
    expect(screen.getByText('ACM & Builders Collective')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'All Clubs' }));
    const clubSearchInput = screen.getByLabelText(/Search student clubs and societies/i);
    fireEvent.change(clubSearchInput, { target: { value: 'Debate' } });
    expect(screen.getByText('Debate & Policy Forum')).toBeInTheDocument();

    // Student Voice petition support & poll voting
    const supportButtons = screen.getAllByRole('button', { name: /Support Idea/i });
    fireEvent.click(supportButtons[0]);
    expect(screen.getByRole('button', { name: /Supported/i })).toBeInTheDocument();

    const pollOption = screen.getByRole('radio', {
      name: /More 24\/7 quiet study rooms & outlets/i,
    });
    fireEvent.click(pollOption);
    expect(pollOption).toHaveAttribute('aria-checked', 'true');
  });

  it('renders Campus Care interactive campus map markers, spatial controls, lifecycle stepper, and verification demo', () => {
    render(<LandingPage />);

    expect(screen.getAllByText('Campus Activity Map').length).toBeGreaterThanOrEqual(1);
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

    // 4-step lifecycle stepper & Student Verification demo
    expect(screen.getByText('TICKET #2025-08412')).toBeInTheDocument();
    expect(screen.getByText('Water pressure is low in Dormitory A')).toBeInTheDocument();

    const lifecycleGroup = screen.getByRole('group', {
      name: /Interactive issue resolution stages/i,
    });
    const stepButtons = lifecycleGroup.querySelectorAll('button');
    fireEvent.click(stepButtons[3]);
    expect(screen.getByText('Verified & Resolved')).toBeInTheDocument();

    const verifyBtn = screen.getByRole('button', { name: /Verify resolution/i });
    fireEvent.click(verifyBtn);
    expect(screen.getByRole('button', { name: /Reset demo/i })).toBeInTheDocument();
  });

  it('filters Campus Issue Board by search input and category pills', () => {
    render(<LandingPage />);

    expect(screen.getByText('Low water pressure in 4th floor showers')).toBeInTheDocument();
    expect(screen.getByText('Lecture Hall projector flickering')).toBeInTheDocument();

    // Filter by Dining pill
    fireEvent.click(screen.getByRole('button', { name: 'Dining' }));
    expect(screen.getByText('Dining Hall east entrance door sensor delay')).toBeInTheDocument();

    // Reset to All areas and search by text
    fireEvent.click(screen.getByRole('button', { name: 'All areas' }));
    const searchInput = screen.getByLabelText(/Search campus issues, buildings, or facilities/i);
    fireEvent.change(searchInput, { target: { value: 'projector' } });

    expect(screen.getByText('Lecture Hall projector flickering')).toBeInTheDocument();
  });

  it('filters Live Campus Pulse notices and resets empty club search results', () => {
    render(<LandingPage />);

    // Campus Pulse filter tabs
    const facilitiesBtn = screen.getByRole('button', { name: 'Facilities' });
    fireEvent.click(facilitiesBtn);
    expect(facilitiesBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Dormitory A Riser Pressure Scheduled Tune-Up')).toBeInTheDocument();

    const allPulseBtn = screen.getByRole('button', { name: 'All' });
    fireEvent.click(allPulseBtn);
    expect(allPulseBtn).toHaveAttribute('aria-pressed', 'true');

    // Empty club search state & reset
    const clubSearchInput = screen.getByLabelText(/Search student clubs and societies/i);
    fireEvent.change(clubSearchInput, { target: { value: 'nonexistent-club-xyz' } });
    expect(screen.getByText('No matching clubs found')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Reset club filters/i }));
    expect(screen.getByText('ACM & Builders Collective')).toBeInTheDocument();
  });
});
