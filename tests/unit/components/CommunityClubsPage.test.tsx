import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { CommunityClubsPage } from '@/features/landing/CommunityClubsPage';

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

describe('CommunityClubsPage (AMU Student Union Clubs & Organizations)', () => {
  it('renders hero, breadcrumb, directory, featured orgs, membership steps, and registration CTA', () => {
    render(<CommunityClubsPage />);

    expect(
      screen.getByRole('heading', { name: /Find your people\.\s*Build your community\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: /Explore student communities\./i })
    ).toBeInTheDocument();
    expect(screen.getByText('Showing 6 organizations')).toBeInTheDocument();

    expect(screen.getByText('AMU Engineering & Innovation Society')).toBeInTheDocument();
    expect(screen.getByText('AMU Debate & Civic Forum')).toBeInTheDocument();
    expect(screen.getByText('Nech Sar Environmental & Volunteer Network')).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: /Your next community starts here\./i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Have an idea for a new community\?/i })
    ).toBeInTheDocument();
  });

  it('filters clubs by category pill, department, status, search, and resets empty state', () => {
    render(<CommunityClubsPage />);

    // Category pill filter
    fireEvent.click(screen.getByRole('button', { name: 'Technology Clubs' }));
    expect(screen.getByText('Showing 1 organization')).toBeInTheDocument();
    expect(screen.getByText('AMU Engineering & Innovation Society')).toBeInTheDocument();

    // Reset pill
    fireEvent.click(screen.getByRole('button', { name: 'All Organizations' }));
    expect(screen.getByText('Showing 6 organizations')).toBeInTheDocument();

    // Status select filter
    fireEvent.change(screen.getByLabelText(/Filter by membership status/i), {
      target: { value: 'selective' },
    });
    expect(screen.getByText('AMU Athletics & Football Collective')).toBeInTheDocument();
    expect(screen.getByText('Showing 1 organization')).toBeInTheDocument();

    // Search producing empty state + reset
    fireEvent.change(screen.getByLabelText(/Search clubs by name/i), {
      target: { value: 'nonexistent-club-xyz' },
    });
    expect(
      screen.getByText('No student organizations match your current filters.')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Reset Filters/i }));
    expect(screen.getByText('Showing 6 organizations')).toBeInTheDocument();
  });

  it('opens OrganizationProfileModal and submits membership request', () => {
    render(<CommunityClubsPage />);

    const viewButtons = screen.getAllByRole('button', { name: /View Organization/i });
    fireEvent.click(viewButtons[0]);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Bereket Solomon · Main Campus Lab B2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Join Organization/i }));
    expect(
      screen.getByText('Membership request recorded for coordinator review.')
    ).toBeInTheDocument();
  });

  it('opens RegisterClubModal and submits new organization proposal', () => {
    render(<CommunityClubsPage />);

    fireEvent.click(screen.getByRole('button', { name: /Register a Club/i }));
    expect(
      screen.getByRole('heading', { name: /Register a Student Organization/i })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Proposed Organization Name/i), {
      target: { value: 'AMU Renewable Energy Society' },
    });
    fireEvent.change(screen.getByLabelText(/Mission & Planned Activities/i), {
      target: { value: 'Student solar design workshops and campus audits.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Submit Proposal/i }));
    expect(
      screen.getByText('Proposal received for Student Union review.')
    ).toBeInTheDocument();
  });
});
