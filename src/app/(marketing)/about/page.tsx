import type { Metadata } from 'next';
import { AboutPage } from '@/features/landing/AboutPage';

export const metadata: Metadata = {
  title: 'About Us — Arba Minch University Student Union',
  description:
    'Learn about the Arba Minch University Student Union: our story, mission, vision, core values, elected executive leadership, departments, and campus impact.',
};

export default function About() {
  return <AboutPage />;
}
