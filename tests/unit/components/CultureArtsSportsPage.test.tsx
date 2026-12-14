import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { CultureArtsSportsPage } from '@/features/landing/CultureArtsSportsPage';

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

describe('CultureArtsSportsPage (AMU Student Union Culture, Arts & Sports)', () => {
  it('renders hero, breadcrumb, all sections, sports tracks, highlights, and Join the Movement CTAs', () => {
    render(<CultureArtsSportsPage />);

    expect(
      screen.getByRole('heading', {
        name: /Celebrate culture\.\s*Express yourself\.\s*Play together\./i,
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: /Culture connects us\./i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Creativity has a place here\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /More than a game\./i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Moments that bring the campus together\./i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Bring your passion\.\s*Find your people\./i })
    ).toBeInTheDocument();

    expect(screen.getByText('Football, Basketball, Volleyball & Athletics')).toBeInTheDocument();
    expect(screen.getByText('Inter-Faculty Cup & Indoor Tournaments')).toBeInTheDocument();

    const exploreAllLink = screen.getByRole('link', { name: /Explore All Communities/i });
    const startOrgLink = screen.getByRole('link', { name: /Start a New Organization/i });
    expect(exploreAllLink).toHaveAttribute('href', '/community/clubs');
    expect(startOrgLink).toHaveAttribute('href', '/community/clubs#register-org');
  });

  it('toggles cultural focus accordions and switches creative discipline details', () => {
    render(<CultureArtsSportsPage />);

    const heritageBtn = screen.getByRole('button', {
      name: /Cultural associations & heritage groups/i,
    });
    const danceBtn = screen.getByRole('button', {
      name: /Traditional dance & music communities/i,
    });

    expect(heritageBtn).toHaveAttribute('aria-expanded', 'true');
    expect(danceBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(danceBtn);
    expect(danceBtn).toHaveAttribute('aria-expanded', 'true');
    expect(heritageBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText(/Amphitheatre Rehearsal Room/i)).toBeInTheDocument();

    const theatreTab = screen.getByRole('tab', { name: /Theatre & drama/i });
    fireEvent.click(theatreTab);
    expect(theatreTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Arba Minch Stage Society')).toBeInTheDocument();
  });

  it('marks Culture, Arts & Sports as active page inside the Community navigation dropdown', () => {
    render(<CultureArtsSportsPage />);

    const communityTrigger = screen.getByRole('button', { name: 'Community' });
    fireEvent.click(communityTrigger);

    const communityLinks = screen.getAllByRole('link', { name: /Culture, Arts & Sports/i });
    expect(communityLinks.length).toBeGreaterThanOrEqual(2);
    expect(communityLinks[0]).toHaveAttribute('aria-current', 'page');
    expect(communityLinks[0]).toHaveAttribute('href', '/community/culture-arts-sports');
  });
});
