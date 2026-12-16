'use client';

import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { LandingHeader } from '@/features/landing/components/LandingHeader';
import { ClubsHeroAndDirectory } from '@/features/landing/components/ClubsHeroAndDirectory';
import { ClubsMembershipAndCta } from '@/features/landing/components/ClubsMembershipAndCta';
import { OrganizationProfileModal } from '@/features/landing/components/ClubsModals';
import { LandingFooter } from '@/features/landing/components/LandingFooter';
import { UnionContentProvider } from '@/features/landing/useUnionContent';
import type { StudentOrgProfile } from '@/features/landing/clubs-data';

export function CommunityClubsPage() {
  const [selectedOrg, setSelectedOrg] = useState<StudentOrgProfile | null>(null);

  return (
    <MotionConfig reducedMotion="user">
      <UnionContentProvider>
        <div className="min-h-screen bg-background text-foreground antialiased selection:bg-primary selection:text-primary-foreground">
          <LandingHeader activePage="community-clubs" />

          <main>
            <ClubsHeroAndDirectory onSelectOrg={(org) => setSelectedOrg(org)} />
            <ClubsMembershipAndCta />
          </main>

          <OrganizationProfileModal org={selectedOrg} onClose={() => setSelectedOrg(null)} />

          <LandingFooter />
        </div>
      </UnionContentProvider>
    </MotionConfig>
  );
}
