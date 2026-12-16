'use client';

import React from 'react';
import { MotionConfig } from 'framer-motion';
import { LandingHeader } from './components/LandingHeader';
import { LandingFooter } from './components/LandingFooter';
import { getActivityBySlug } from './activities-data';
import { EventDetailsHeroAndOverview } from './components/EventDetailsHeroAndOverview';
import { EventDetailsVenueAndRegistration } from './components/EventDetailsVenueAndRegistration';
import { UnionContentProvider, mergeActivitiesWithCms, useUnionContent } from './useUnionContent';
import { CAMPUS_ACTIVITIES } from './activities-data';

function EventDetailsResolvedContent({ slug }: { slug: string }) {
  const { activities: liveActivities } = useUnionContent();
  const all = mergeActivitiesWithCms(CAMPUS_ACTIVITIES, liveActivities);
  const event = all.find((item) => item.slug === slug) ?? getActivityBySlug(slug);
  return (
    <>
      <EventDetailsHeroAndOverview event={event} />
      <EventDetailsVenueAndRegistration event={event} />
    </>
  );
}

export function EventDetailsPage({ slug = 'nech-sar-culture-ideas-festival' }: { slug?: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <UnionContentProvider>
        <div className="min-h-screen bg-background pb-16 text-foreground antialiased selection:bg-primary selection:text-primary-foreground md:pb-0">
          <LandingHeader activePage="activities" />
          <main>
            <EventDetailsResolvedContent slug={slug} />
          </main>
          <LandingFooter />
        </div>
      </UnionContentProvider>
    </MotionConfig>
  );
}
