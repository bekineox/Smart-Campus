import type { Metadata } from 'next';
import { ActivitiesPage } from '@/features/landing/ActivitiesPage';

export const metadata: Metadata = {
  title: 'Activities & Events — AMU Student Union',
  description:
    'Discover upcoming student conferences, cultural festivals, workshops, tournaments, and the official campus events calendar at Arba Minch University.',
};

export default function ActivitiesRoutePage() {
  return <ActivitiesPage />;
}
