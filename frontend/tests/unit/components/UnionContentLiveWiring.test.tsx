import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { LandingPage } from '@/features/landing/LandingPage';
import { AboutPage } from '@/features/landing/AboutPage';
import { ActivitiesPage } from '@/features/landing/ActivitiesPage';
import { EventDetailsPage } from '@/features/landing/EventDetailsPage';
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
    localStorage.clear();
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
      'https://res.cloudinary.com/demo/video/upload/w_1600,c_limit,f_auto,q_auto:good,vc_auto/smart-campus/union/campus-tour.mp4'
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

    // 3-division video quality selector: Medium -> Normal -> Original
    fireEvent.click(screen.getByRole('button', { name: 'Medium' }));
    expect(container.querySelector('video')).toHaveAttribute(
      'src',
      'https://res.cloudinary.com/demo/video/upload/w_960,c_limit,f_auto,q_auto:eco,vc_auto/smart-campus/union/campus-tour.mp4'
    );

    // WCAG 2.2.2 pause/play toggle for looping hero video
    const pauseBtn = screen.getByRole('button', { name: /Pause background video/i });
    expect(pauseBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(pauseBtn);
    const playBtn = screen.getByRole('button', { name: /Play background video/i });
    expect(playBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(playBtn);
    expect(screen.getByRole('button', { name: /Pause background video/i })).toHaveAttribute(
      'aria-pressed',
      'false'
    );

    // Hero strip shows plain copy and "—" when live overview data is absent
    expect(screen.getByText('Live Tracking')).toBeInTheDocument();
    expect(screen.queryByText('Real-time SSE')).not.toBeInTheDocument();
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(2);

    fireEvent.click(screen.getByRole('button', { name: 'Original' }));
    expect(container.querySelector('video')).toHaveAttribute(
      'src',
      'https://res.cloudinary.com/demo/video/upload/smart-campus/union/campus-tour.mp4'
    );

    // If the configured hero image fails, fall back first to Cloudinary video poster, then local campus image
    fireEvent.error(posterImg);
    expect(posterImg).toHaveAttribute(
      'src',
      'https://res.cloudinary.com/demo/video/upload/so_0,f_jpg,q_auto:good,w_1920/smart-campus/union/campus-tour.jpg'
    );
    fireEvent.error(posterImg);
    expect(posterImg).toHaveAttribute('src', '/images/union/about-hero.jpg');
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

  it('merges live CMS activities into Activities Calendar, Past Activities Archive, and Event Details related events', () => {
    const liveData = {
      hasLiveData: true,
      blocks: [],
      news: [],
      clubs: [],
      leaders: [],
      opportunities: [],
      activities: [
        {
          id: 'cms-act-1',
          slug: 'spring-ai-makers-summit-2027',
          title: 'Spring AI & Makers Summit 2027',
          shortTitle: 'Spring AI Summit',
          summary: 'Campus-wide engineering and AI build summit.',
          overviewParagraph: 'Hands-on student hardware and AI prototypes.',
          category: 'Workshops & Seminars',
          statusLabel: 'Registration Open',
          timeframe: 'upcoming',
          dateRangeBucket: 'next-month',
          dateLabel: 'Mar 15, 2027',
          timeLabel: '10:00 AM – 4:00 PM',
          venue: 'Engineering Innovation Hall',
          campusLocation: 'Main Campus',
          organizer: 'AMU Student Union',
          contactEmail: 'union@amu.edu.et',
          participationModel: 'Free registration',
          objectives: 'Showcase student prototypes',
          requirements: 'AMU Student ID',
          speakers: 'Student Makers',
          imageUrl: '/images/union/acad-cs.jpg',
          imageAlt: 'Spring AI Summit',
          featured: false,
          displayMode: 'row',
          calendarMonthKey: null,
          calendarDay: null,
        },
        {
          id: 'cms-act-2',
          slug: 'archived-rift-valley-symposium-2027',
          title: 'Archived Rift Valley Water Symposium',
          shortTitle: 'Water Symposium',
          summary: 'Recap of student hydrology presentations.',
          overviewParagraph: 'Archived recap.',
          category: 'Technology',
          statusLabel: 'Registration Closed',
          timeframe: 'past',
          dateRangeBucket: 'this-month',
          dateLabel: 'Jan 12, 2027',
          timeLabel: '2:00 PM – 5:00 PM',
          venue: 'Senate Hall',
          campusLocation: 'Main Campus',
          organizer: 'AMU Student Union',
          contactEmail: 'union@amu.edu.et',
          participationModel: 'Open',
          objectives: 'Share research',
          requirements: 'None',
          speakers: 'Hydrology Club',
          imageUrl: '/images/union/acad-engineering.jpg',
          imageAlt: 'Water Symposium archive',
          featured: false,
          displayMode: 'row',
          calendarMonthKey: null,
          calendarDay: null,
        },
      ],
    };

    // 1. Activities Calendar picks up March 2027 from dateLabel "Mar 15, 2027"
    const { unmount: unmountAct } = render(
      <UnionContentProvider initialData={liveData}>
        <ActivitiesPage />
      </UnionContentProvider>
    );

    // Step Dec 2026 -> Jan 2027 -> Feb 2027 -> Mar 2027
    const nextMonthBtn = screen.getByRole('button', { name: 'Next month' });
    fireEvent.click(nextMonthBtn);
    fireEvent.click(nextMonthBtn);
    fireEvent.click(nextMonthBtn);
    expect(screen.getByRole('heading', { name: 'March 2027' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'March 15, 2027' })).toBeInTheDocument();
    expect(screen.getAllByText('Spring AI & Makers Summit 2027').length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('button', { name: 'List View' }));
    expect(screen.getAllByText('Spring AI & Makers Summit 2027').length).toBeGreaterThanOrEqual(1);
    unmountAct();

    // 2. Past Activities Archive merges CMS timeframe === 'past' activities
    const { unmount: unmountPast } = render(
      <UnionContentProvider initialData={liveData}>
        <PastActivitiesPage />
      </UnionContentProvider>
    );
    expect(
      screen.getByRole('heading', { name: 'Archived Rift Valley Water Symposium' })
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Filter archive by year/i), {
      target: { value: '2027' },
    });
    expect(screen.getByText('Showing 1 past activity')).toBeInTheDocument();
    unmountPast();

    // 3. Event Details related events includes CMS upcoming activity
    render(
      <UnionContentProvider initialData={liveData}>
        <EventDetailsPage slug="nech-sar-culture-ideas-festival" />
      </UnionContentProvider>
    );
    expect(
      screen.getByRole('heading', { name: 'Spring AI & Makers Summit 2027' })
    ).toBeInTheDocument();
  });
});
