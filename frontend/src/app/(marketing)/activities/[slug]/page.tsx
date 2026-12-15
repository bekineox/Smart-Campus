import type { Metadata } from 'next';
import { EventDetailsPage } from '@/features/landing/EventDetailsPage';
import { CAMPUS_ACTIVITIES, getActivityBySlug } from '@/features/landing/activities-data';

export function generateStaticParams() {
  return CAMPUS_ACTIVITIES.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = getActivityBySlug(slug);
  return {
    title: `${event.title} — AMU Student Union`,
    description: event.summary,
  };
}

export default async function ActivityDetailRoutePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <EventDetailsPage slug={slug} />;
}
