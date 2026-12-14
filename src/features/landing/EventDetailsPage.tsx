'use client';

import React from 'react';
import { MotionConfig } from 'framer-motion';
import { LandingHeader } from './components/LandingHeader';
import { LandingFooter } from './components/LandingFooter';
import { getActivityBySlug } from './activities-data';
import { EventDetailsHeroAndOverview } from './components/EventDetailsHeroAndOverview';
import { EventDetailsVenueAndRegistration } from './components/EventDetailsVenueAndRegistration';

export function EventDetailsPage({ slug = 'nech-sar-culture-ideas-festival' }: { slug?: string }) {
  const event = getActivityBySlug(slug);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F4F0E8] pb-16 text-[#142438] antialiased selection:bg-[#B98256] selection:text-[#142438] md:pb-0">
        <LandingHeader activePage="activities" />
        <main>
          <EventDetailsHeroAndOverview event={event} />
          <EventDetailsVenueAndRegistration event={event} />
        </main>
        <LandingFooter />
      </div>
    </MotionConfig>
  );
}
