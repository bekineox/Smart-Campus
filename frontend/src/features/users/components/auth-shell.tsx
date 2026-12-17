'use client';

import { useState } from 'react';
import Link from 'next/link';
import { SmartCampusLogo } from '@/components/brand/smart-campus-logo';
import { Button } from '@/components/ui/button';
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalTitle,
} from '@/components/ui/modal';

type AuthShellProps = {
  title: string;
  subtitle: string;
  children: React.ReactNode;
};

type PolicyKind = 'terms' | 'privacy' | null;

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  const [policyOpen, setPolicyOpen] = useState<PolicyKind>(null);

  return (
    <div className="architectural-grid relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-10">
      {/* Subtle Fluent ambient backdrop glow (4-6% accent tint) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 h-[420px] w-[720px] -translate-x-1/2 -translate-y-1/3 rounded-full bg-[var(--accent-signal)]/[0.06] blur-3xl"
      />

      <main className="relative z-10 w-full max-w-[440px]">
        <div
          aria-labelledby="auth-title"
          className="acrylic-surface rounded-lg p-7 sm:p-8"
        >
          <div className="mb-6 flex items-center justify-between border-b border-border pb-5">
            <Link href="/" className="inline-flex">
              <SmartCampusLogo
                size="md"
                tone="primary"
                subtitle="Campus Issue Reporting Platform"
              />
            </Link>
            <span className="rounded-md border border-border bg-card/70 px-2 py-0.5 font-mono text-[12px] font-medium uppercase tracking-wider text-muted-foreground">
              Auth
            </span>
          </div>

          <div className="mb-6">
            <h2
              id="auth-title"
              className="text-[20px] font-semibold tracking-tight text-foreground"
            >
              {title}
            </h2>
            <p className="mt-1 text-[13px] text-muted-foreground">
              {subtitle}
            </p>
          </div>

          {children}
        </div>
      </main>

      <footer className="relative z-10 mt-6 flex items-center gap-2 font-mono text-[12px] text-muted-foreground">
        <span>© 2026 Smart Campus</span>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => setPolicyOpen('terms')}
          className="rounded-sm hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Terms
        </button>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => setPolicyOpen('privacy')}
          className="rounded-sm hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Privacy
        </button>
      </footer>

      <Modal
        open={policyOpen !== null}
        onOpenChange={(open) => {
          if (!open) setPolicyOpen(null);
        }}
      >
        <ModalContent size="md" className="p-6">
          <ModalTitle>
            {policyOpen === 'terms' ? 'Terms of Use' : 'Privacy Notice'}
          </ModalTitle>
          <ModalDescription className="mt-2 text-[13px] leading-relaxed">
            {policyOpen === 'terms'
              ? 'Smart Campus is provided for university students, facility staff, and administrators to report and resolve campus infrastructure issues responsibly.'
              : 'Your account details and submitted issue reports are stored securely in the university system solely for authentication, assignment routing, and resolution tracking.'}
          </ModalDescription>
          <div className="mt-5 flex justify-end border-t border-border pt-4">
            <Button type="button" size="sm" onClick={() => setPolicyOpen(null)}>
              Close
            </Button>
          </div>
        </ModalContent>
      </Modal>
    </div>
  );
}
