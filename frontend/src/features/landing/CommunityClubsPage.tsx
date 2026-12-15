'use client';

import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { LandingHeader } from '@/features/landing/components/LandingHeader';
import { ClubsHeroAndDirectory } from '@/features/landing/components/ClubsHeroAndDirectory';
import { ClubsMembershipAndCta } from '@/features/landing/components/ClubsMembershipAndCta';
import {
  OrganizationProfileModal,
  RegisterClubModal,
} from '@/features/landing/components/ClubsModals';
import { LandingFooter } from '@/features/landing/components/LandingFooter';
import { UnionContentProvider } from '@/features/landing/useUnionContent';
import type { StudentOrgProfile } from '@/features/landing/clubs-data';

export function CommunityClubsPage() {
  const [selectedOrg, setSelectedOrg] = useState<StudentOrgProfile | null>(null);
  const [registerOpen, setRegisterOpen] = useState(false);

  return (
    <MotionConfig reducedMotion="user">
      <UnionContentProvider>
        <div className="min-h-screen bg-[#F4F0E8] text-[#142438] antialiased selection:bg-[#B98256] selection:text-[#142438]">
          <LandingHeader activePage="community-clubs" />

          <main>
            <ClubsHeroAndDirectory
              onSelectOrg={(org) => setSelectedOrg(org)}
              onOpenRegister={() => setRegisterOpen(true)}
            />
            <ClubsMembershipAndCta onOpenRegister={() => setRegisterOpen(true)} />
          </main>

          <OrganizationProfileModal org={selectedOrg} onClose={() => setSelectedOrg(null)} />
          <RegisterClubModal isOpen={registerOpen} onClose={() => setRegisterOpen(false)} />

          <LandingFooter />
        </div>
      </UnionContentProvider>
    </MotionConfig>
  );
}
