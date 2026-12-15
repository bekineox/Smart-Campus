import type { Metadata } from 'next';
import { AcademicInnovationPage } from '@/features/landing/AcademicInnovationPage';

export const metadata: Metadata = {
  title: 'Academic & Innovation — Arba Minch University Student Union',
  description:
    'Explore academic societies, software & robotics labs, student startups, hackathons, and research communities at Arba Minch University.',
};

export default function AcademicInnovationRoute() {
  return <AcademicInnovationPage />;
}
