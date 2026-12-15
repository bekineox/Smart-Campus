import { render, screen, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { LandingPage } from '@/features/landing/LandingPage';
import { AboutPage } from '@/features/landing/AboutPage';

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

describe('Public pages live CMS wiring', () => {
  it('renders custom headline and Cloudinary hero photo saved in Union Studio', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        if (url.includes('/api/public/union-content')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                hasLiveData: true,
                blocks: [
                  {
                    id: 'blk-1',
                    pageKey: 'home',
                    sectionKey: 'hero',
                    eyebrow: 'Spring 2027 Assembly',
                    headline: 'Student Power in Action.',
                    subheadline: 'Custom subheadline updated by Union President.',
                    ctaLabel: 'See New Priorities',
                    ctaHref: '#about',
                    secondaryCtaLabel: 'Join Clubs',
                    secondaryCtaHref: '/community/clubs',
                    imageUrl: 'https://res.cloudinary.com/demo/image/upload/smart-campus/union/president-hero.jpg',
                    imageAlt: 'New student assembly hero banner',
                  },
                ],
                news: [],
                activities: [],
                clubs: [],
                leaders: [],
                opportunities: [],
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            )
          );
        }
        return Promise.resolve(
          new Response(JSON.stringify({ hasLiveData: false, advisories: [] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        );
      })
    );

    render(<LandingPage />);

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Student Power in Action\./i })
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText('Custom subheadline updated by Union President.')
    ).toBeInTheDocument();
    expect(screen.getByAltText('New student assembly hero banner')).toHaveAttribute(
      'src',
      'https://res.cloudinary.com/demo/image/upload/smart-campus/union/president-hero.jpg'
    );
  });

  it('renders live executive cabinet portraits uploaded in Union Studio on About Us', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        if (url.includes('/api/public/union-content')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                hasLiveData: true,
                blocks: [],
                news: [],
                activities: [],
                clubs: [],
                leaders: [
                  {
                    id: 'ldr-1',
                    name: 'Meron Tadesse',
                    roleTitle: 'Student Union President',
                    campus: 'Main Campus',
                    bio: 'Leading cross-campus housing, study space, and digital welfare initiatives.',
                    photoUrl: 'https://res.cloudinary.com/demo/image/upload/smart-campus/union/meron.jpg',
                    displayOrder: 1,
                  },
                ],
                opportunities: [],
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            )
          );
        }
        return Promise.resolve(
          new Response(JSON.stringify({ hasLiveData: false }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        );
      })
    );

    render(<AboutPage />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Meron Tadesse' })).toBeInTheDocument();
    });

    expect(
      screen.getByAltText('Meron Tadesse — Student Union President')
    ).toHaveAttribute(
      'src',
      'https://res.cloudinary.com/demo/image/upload/smart-campus/union/meron.jpg'
    );
  });
});
