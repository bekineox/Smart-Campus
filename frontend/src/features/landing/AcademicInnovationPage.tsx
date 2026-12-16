'use client';

import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { LandingHeader } from '@/features/landing/components/LandingHeader';
import { AcademicHeroAndDirectory } from '@/features/landing/components/AcademicHeroAndDirectory';
import { AcademicStoriesAndPrograms } from '@/features/landing/components/AcademicStoriesAndPrograms';
import { InitiativeModal } from '@/features/landing/components/InitiativeModal';
import { LandingFooter } from '@/features/landing/components/LandingFooter';
import { UnionContentProvider } from '@/features/landing/useUnionContent';

export function AcademicInnovationPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [prefillTitle, setPrefillTitle] = useState('');

  const handleOpenInitiative = (title?: string) => {
    setPrefillTitle(title ?? '');
    setModalOpen(true);
  };

  return (
    <MotionConfig reducedMotion="user">
      <UnionContentProvider>
        <div className="min-h-screen bg-background text-foreground antialiased selection:bg-primary selection:text-primary-foreground">
          <LandingHeader activePage="community-academic" />

          <main>
            <AcademicHeroAndDirectory onOpenInitiative={handleOpenInitiative} />
            <AcademicStoriesAndPrograms onOpenInitiative={handleOpenInitiative} />
          </main>

          <InitiativeModal
            isOpen={modalOpen}
            initialTitle={prefillTitle}
            onClose={() => setModalOpen(false)}
          />

          <LandingFooter />
        </div>
      </UnionContentProvider>
    </MotionConfig>
  );
}
