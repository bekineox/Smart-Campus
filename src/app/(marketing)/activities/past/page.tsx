import type { Metadata } from 'next';
import { PastActivitiesPage } from '@/features/landing/PastActivitiesPage';

export const metadata: Metadata = {
  title: 'Past Activities & Highlights — AMU Student Union',
  description:
    'Browse the Arba Minch University Student Union archive of cultural festivals, engineering expos, sports finals, and campus photo highlights.',
};

export default function PastActivitiesRoutePage() {
  return <PastActivitiesPage />;
}
