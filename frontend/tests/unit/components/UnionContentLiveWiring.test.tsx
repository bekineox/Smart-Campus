import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { LandingPage } from '@/features/landing/LandingPage';
import { AboutPage } from '@/features/landing/AboutPage';
import { ServiceReportIssuePage } from '@/features/landing/ServiceReportIssuePage';
import { PastActivitiesPage } from '@/features/landing/PastActivitiesPage';
import { UnionContentProvider } from '@/features/landing/useUnionContent';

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

  it('renders looping muted hero background video with poster fallback when videoUrl is saved in Union Studio', async () => {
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
                    id: 'blk-hero-vid',
                    pageKey: 'home',
                    sectionKey: 'hero',
                    headline: 'Campus Motion Hero.',
                    imageUrl: '/images/union/hero-campus.jpg',
                    imageAlt: 'Campus aerial video fallback',
                    metaJson: {
                      videoUrl: 'https://res.cloudinary.com/demo/video/upload/smart-campus/union/campus-tour.mp4',
                      videoPublicId: 'smart-campus/union/campus-tour',
                    },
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

    const { container } = render(<LandingPage />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Campus Motion Hero\./i })).toBeInTheDocument();
    });

    const posterImg = screen.getByAltText('Campus aerial video fallback');
    expect(posterImg).toHaveAttribute('src', '/images/union/hero-campus.jpg');

    const videoEl = container.querySelector('video');
    expect(videoEl).toBeTruthy();
    expect(videoEl).toHaveAttribute(
      'src',
      'https://res.cloudinary.com/demo/video/upload/f_auto,q_auto:good,vc_auto/smart-campus/union/campus-tour.mp4'
    );
    expect(videoEl).toHaveAttribute('poster', '/images/union/hero-campus.jpg');
    expect(videoEl).toHaveClass('opacity-0');

    // Early canPlay should keep the fallback image visible until playback starts or buffers through
    if (videoEl) {
      fireEvent.canPlay(videoEl);
    }
    expect(videoEl).toHaveClass('opacity-0');

    if (videoEl) {
      fireEvent.playing(videoEl);
    }
    expect(videoEl).toHaveClass('opacity-100');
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

  it('wires custom Union Studio blocks into Home secondary sections, Services, and Past Activities', async () => {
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
                    id: 'blk-rep',
                    pageKey: 'home',
                    sectionKey: 'representation',
                    headline: 'Student Senate Voice Direct.',
                    imageUrl: '/images/union/about-stand-for.jpg',
                    imageAlt: 'Custom representation image',
                  },
                  {
                    id: 'blk-svc',
                    pageKey: 'services-report',
                    sectionKey: 'hero',
                    headline: 'Report Facility Issues Fast.',
                    imageUrl: '/images/union/about-impact.jpg',
                    imageAlt: 'Custom report service banner',
                  },
                  {
                    id: 'blk-past',
                    pageKey: 'activities-past',
                    sectionKey: 'hero',
                    headline: 'Campus Memories Preserved.',
                    imageUrl: '/images/union/activities-past-orientation.jpg',
                    imageAlt: 'Custom past archive hero',
                  },
                  {
                    id: 'blk-past-gal',
                    pageKey: 'activities-past',
                    sectionKey: 'gallery',
                    metaJson: {
                      calloutTitle: 'Custom Past Lens Highlights.',
                      items: [
                        {
                          id: 'custom-photo-1',
                          title: 'Live Cloudinary Campus Celebration',
                          imageUrl: '/images/union/about-impact.jpg',
                          imageAlt: 'Custom campus gallery photo',
                        },
                      ],
                    },
                  },
                  {
                    id: 'blk-header',
                    pageKey: 'site',
                    sectionKey: 'header',
                    headline: 'AMU Union Custom',
                    metaJson: {
                      bannerEnabled: true,
                      bannerText: 'Spring Elections Registration Open Now',
                      bannerHref: '/activities',
                    },
                  },
                  {
                    id: 'blk-footer',
                    pageKey: 'site',
                    sectionKey: 'footer',
                    ctaLabel: 'press@amu.edu.et',
                    metaJson: {
                      caption: '© 2027 AMU Student Union Custom Footer.',
                      items: [{ id: 'soc-1', title: 'Campus Radio', href: '/news' }],
                    },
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

    const { unmount: unmountReport } = render(<ServiceReportIssuePage />);
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Report Facility Issues Fast\./i })
      ).toBeInTheDocument();
    });
    expect(screen.getByAltText('Custom report service banner')).toHaveAttribute(
      'src',
      '/images/union/about-impact.jpg'
    );
    unmountReport();

    render(<PastActivitiesPage />);
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Campus Memories Preserved\./i })
      ).toBeInTheDocument();
    });
    expect(screen.getByAltText('Custom past archive hero')).toHaveAttribute(
      'src',
      '/images/union/activities-past-orientation.jpg'
    );
    expect(screen.getByText('Spring Elections Registration Open Now')).toBeInTheDocument();
    expect(screen.getByText('press@amu.edu.et')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Campus Radio' })).toHaveAttribute('href', '/news');
    expect(screen.getByText('Live Cloudinary Campus Celebration')).toBeInTheDocument();
  });

  it('hydrates SSR initialData synchronously with zero fallback flash and optimizes versioned Cloudinary image URLs', () => {
    const fetchSpy = vi.fn<(url: string) => Promise<Response>>(() =>
      Promise.resolve(
        new Response(JSON.stringify({ hasLiveData: false, advisories: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
    );
    vi.stubGlobal('fetch', fetchSpy);

    render(
      <UnionContentProvider
        initialData={{
          hasLiveData: true,
          blocks: [
            {
              id: 'blk-ssr-hero',
              pageKey: 'home',
              sectionKey: 'hero',
              eyebrow: null,
              headline: 'Instant SSR Campus View.',
              subheadline: null,
              body: null,
              ctaLabel: null,
              ctaHref: null,
              secondaryCtaLabel: null,
              secondaryCtaHref: null,
              imageUrl:
                'https://res.cloudinary.com/demo/image/upload/v1776345000/smart-campus/union/campus-ssr.jpg',
              imageAlt: 'SSR Cloudinary hero image',
            },
          ],
          news: [],
          activities: [],
          clubs: [],
          leaders: [],
          opportunities: [],
        }}
      >
        <LandingPage />
      </UnionContentProvider>
    );

    // Synchronously available on initial render (no waitFor, no AI fallback image flash)
    expect(
      screen.getByRole('heading', { name: /Instant SSR Campus View\./i })
    ).toBeInTheDocument();
    expect(screen.getByAltText('SSR Cloudinary hero image')).toHaveAttribute(
      'src',
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto:good,c_limit,w_1600/v1776345000/smart-campus/union/campus-ssr.jpg'
    );

    const calledUnionContent = fetchSpy.mock.calls.some(
      ([url]) => typeof url === 'string' && url.includes('/api/public/union-content')
    );
    expect(calledUnionContent).toBe(false);
  });
});
