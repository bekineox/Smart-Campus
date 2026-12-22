import type { Metadata } from 'next';
import { LandingPage } from '@/features/landing/LandingPage';

export const metadata: Metadata = {
  title: 'AMU Student Union — Arba Minch University',
  description:
    'The official Student Union portal of Arba Minch University: student representation, campus clubs, events calendar, Campus Care issue tracking, scholarships, and official notices.',
};

export default function Home() {
  return <LandingPage />;
}
