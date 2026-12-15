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

describe('LandingPage (AMU Student Union Editorial Design)', () => {
  it('renders header navigation, hero display headline, and all editorial sections', () => {
    render(<LandingPage />);

    // Brand & Hero
    expect(screen.getAllByText('AMU Student Union').length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByRole('heading', { name: /Where voices\s*become a force\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Discover the Union/i })).toHaveAttribute(
      'href',
      '#about'
    );
    expect(screen.getByRole('link', { name: /Explore Our Community/i })).toHaveAttribute(
      'href',
      '#community'
    );

    // Core Sections
    expect(
      screen.getByRole('heading', { name: /A union built around students\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Find your people\./i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Your voice deserves to be heard\./i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Life beyond the classroom\./i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /What's happening around us\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Make your next move\./i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /The university is ours to shape\./i })
    ).toBeInTheDocument();
  });

  it('supports interactive Mission/Vision tabs, header search, and dropdown menus', () => {
    render(<LandingPage />);

    // Mission / Vision toggle
    const missionBtn = screen.getByRole('button', { name: 'Our Mission' });
    fireEvent.click(missionBtn);
    expect(missionBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/champion student academic freedom/i)).toBeInTheDocument();

    // Header search toggle & filter
    const searchToggle = screen.getByRole('button', { name: /Search portal/i });
    fireEvent.click(searchToggle);
    const searchInput = screen.getByLabelText(/Search clubs, events, or student services/i);
    fireEvent.change(searchInput, { target: { value: 'issue' } });
    expect(screen.getByRole('link', { name: 'Report a Campus Issue' })).toHaveAttribute(
      'href',
      '/student/report-issue'
    );

    // Community dropdown (click + hover)
    const communityBtn = screen.getByRole('button', { name: /^Community$/i });
    fireEvent.mouseEnter(communityBtn.parentElement!);
    expect(communityBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menuitem', { name: /Clubs & Organizations/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Academic & Innovation/i })).toBeInTheDocument();

    // Switching hover to Student Services swaps the open dropdown
    const servicesBtn = screen.getByRole('button', { name: /^Student Services$/i });
    fireEvent.mouseEnter(servicesBtn.parentElement!);
    expect(servicesBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menuitem', { name: /Report a Campus Issue/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Track Reported Concerns/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Scholarships & Internships/i })).toBeInTheDocument();
  });

  it('supports interactive Club Directory drawer and Event registration toggles', () => {
    render(<LandingPage />);

    // Open Club Directory
    fireEvent.click(screen.getByRole('button', { name: /Explore All Communities/i }));
    expect(screen.getByText('All Active Communities')).toBeInTheDocument();

    // Filter by Technology
    fireEvent.click(screen.getByRole('button', { name: 'Technology' }));
    expect(screen.getByText('ACM & Builders Collective')).toBeInTheDocument();

    // Request to join club
    const joinButtons = screen.getAllByRole('button', { name: /Request to Join/i });
    fireEvent.click(joinButtons[0]);
    expect(screen.getByRole('button', { name: /Interest Saved/i })).toBeInTheDocument();

    // Featured Festival & Upcoming Event RSVP toggles
    const festivalBtn = screen.getByRole('button', { name: /Register for Festival/i });
    fireEvent.click(festivalBtn);
    expect(festivalBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Registered for Festival/i })).toBeInTheDocument();

    const reserveBtn = screen.getByRole('button', { name: /Reserve Seat/i });
    fireEvent.click(reserveBtn);
    expect(screen.getByRole('button', { name: /Seat Reserved/i })).toBeInTheDocument();
  });

  it('links Report an Issue actions directly to Campus Care intake', () => {
    render(<LandingPage />);

    const reportLinks = screen.getAllByRole('link', { name: /Report an Issue/i });
    expect(reportLinks.length).toBeGreaterThanOrEqual(2);
    expect(reportLinks[0]).toHaveAttribute('href', '/student/report-issue');
  });

  it('renders the university campus hero video background with accessible playback controls', () => {
    const { container } = render(<LandingPage />);

    const videoEl = container.querySelector('video');
    expect(videoEl).toBeInTheDocument();
    expect(videoEl).toHaveAttribute('poster', '/images/union/hero-campus.jpg');
    expect(videoEl).toHaveAttribute('loop');
    expect(videoEl).toHaveAttribute('playsinline');
    expect(videoEl?.querySelector('source')).toHaveAttribute('src', '/videos/amu-campus.mp4');

    const pauseBtn = screen.getByRole('button', { name: /Pause campus background video/i });
    expect(pauseBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(pauseBtn);
    expect(
      screen.getByRole('button', { name: /Play campus background video/i })
    ).toHaveAttribute('aria-pressed', 'true');
  });
});
