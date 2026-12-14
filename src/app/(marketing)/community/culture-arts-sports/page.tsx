import type { Metadata } from 'next';
import { CultureArtsSportsPage } from '@/features/landing/CultureArtsSportsPage';

export const metadata: Metadata = {
  title: 'Culture, Arts & Sports — AMU Student Union',
  description:
    'Celebrate culture, express creativity through campus arts communities, and join competitive and recreational student sports at Arba Minch University.',
};

export default function CommunityCultureArtsSportsRoutePage() {
  return <CultureArtsSportsPage />;
}
