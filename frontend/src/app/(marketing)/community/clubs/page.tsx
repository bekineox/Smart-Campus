import type { Metadata } from 'next';
import { CommunityClubsPage } from '@/features/landing/CommunityClubsPage';

export const metadata: Metadata = {
  title: 'Clubs & Organizations — Arba Minch University Student Union',
  description:
    'Browse registered student clubs, academic societies, cultural ensembles, sports teams, and volunteer organizations at Arba Minch University.',
};

export default function CommunityClubsRoute() {
  return <CommunityClubsPage />;
}
