import type { Metadata } from 'next';
import { ServiceScholarshipsPage } from '@/features/landing/ServiceScholarshipsPage';

export const metadata: Metadata = {
  title: 'Scholarships & Internships — AMU Student Union',
  description:
    'Explore merit scholarships, paid internships, micro-research grants, and Student Union endorsement services at Arba Minch University.',
};

export default function ServiceScholarshipsRoutePage() {
  return <ServiceScholarshipsPage />;
}
