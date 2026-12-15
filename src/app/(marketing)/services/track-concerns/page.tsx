import type { Metadata } from 'next';
import { ServiceTrackConcernsPage } from '@/features/landing/ServiceTrackConcernsPage';

export const metadata: Metadata = {
  title: 'Track Reported Concerns — AMU Student Union',
  description:
    'Inspect live Campus Care progress, operational advisories, and student-verified concern resolution across Arba Minch University.',
};

export default function ServiceTrackConcernsRoutePage() {
  return <ServiceTrackConcernsPage />;
}
