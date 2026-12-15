import type { Metadata } from 'next';
import { NewsPage } from '@/features/landing/NewsPage';

export const metadata: Metadata = {
  title: 'News & Official Dispatches — AMU Student Union',
  description:
    'Read official Student Union notices, campus operational bulletins, welfare committee summaries, and student research stories at Arba Minch University.',
};

export default function NewsRoutePage() {
  return <NewsPage />;
}
