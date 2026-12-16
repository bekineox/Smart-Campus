import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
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

describe('AboutPage (AMU Student Union About Us)', () => {
  it('renders About hero, breadcrumb, story, mission/vision/values, mandate, leadership, departments, impact, and CTA', () => {
    render(<AboutPage />);

    // Active About nav item & Breadcrumb
    const aboutLinks = screen.getAllByRole('link', { name: 'About' });
    expect(aboutLinks[0]).toHaveAttribute('aria-current', 'page');

    const breadcrumbNav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(breadcrumbNav).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /More than a union\. A voice for every student\./i })).toBeInTheDocument();

    // Story & Mission / Vision / Values
    expect(
      screen.getByRole('heading', { name: /Built on the power of student representation\./i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: /Represent student interests and advocate for an inclusive, supportive university environment\./i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText('Representation')).toBeInTheDocument();
    expect(screen.getByText('Transparency')).toBeInTheDocument();
    expect(screen.getByText('Collaboration')).toBeInTheDocument();

    // All-Campus President sits right after the About Hero and before Our Story
    const heroHeading = screen.getByRole('heading', {
      name: /More than a union\. A voice for every student\./i,
    });
    const presidentHeading = screen.getByRole('heading', { name: 'Abebe Tadesse' });
    const storyHeading = screen.getByRole('heading', {
      name: /Built on the power of student representation\./i,
    });
    expect(
      heroHeading.compareDocumentPosition(presidentHeading) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      presidentHeading.compareDocumentPosition(storyHeading) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      screen.getByText('All-Campus Student Union President · All Six Campuses')
    ).toBeInTheDocument();

    // Mandate, Leadership, Governance, Impact, Final CTA
    expect(screen.getByRole('heading', { name: /Our mandate across campus life\./i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /The people behind your voice\./i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Departments and structure\./i })).toBeInTheDocument();
    expect(screen.getByText('Academic & Senate Affairs')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Work grounded in everyday student life\./i })).toBeInTheDocument();
    expect(screen.getByText('6 Campuses')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Your voice belongs here\./i })).toBeInTheDocument();

    // Ensure no raw mockup placeholders remain
    expect(screen.queryByText(/Name Placeholder/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Portrait Placeholder/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Verified Metric/i)).not.toBeInTheDocument();
  });

  it('toggles executive leadership office hours cleanly', () => {
    render(<AboutPage />);

    const toggleBtn = screen.getByRole('button', { name: /Meet Our Leadership/i });
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByText('Student Center 201')).not.toBeInTheDocument();

    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Student Center 201')).toBeInTheDocument();
    expect(screen.getByText(/Mon & Wed · 14:00–16:30/i)).toBeInTheDocument();
  });
});
