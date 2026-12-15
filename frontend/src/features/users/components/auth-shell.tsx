'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { SmartCampusLogo } from '@/components/brand/smart-campus-logo';
import { Button } from '@/components/ui/button';

type AuthShellProps = {
  title: string;
  subtitle: string;
  children: React.ReactNode;
};

type PolicyKind = 'terms' | 'privacy' | null;

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  const [policyOpen, setPolicyOpen] = useState<PolicyKind>(null);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <main className="w-full max-w-[440px]">
        <div
          aria-labelledby="auth-title"
          className="rounded-xl border border-border bg-card p-7 shadow-card sm:p-8"
        >
          <div className="mb-6">
            <Link href="/" className="inline-flex">
              <SmartCampusLogo
                size="md"
                tone="primary"
                subtitle="Campus Issue Reporting Platform"
              />
            </Link>
          </div>

          <div className="mb-6">
            <h2
              id="auth-title"
              className="text-[22px] font-bold tracking-tight text-foreground"
            >
              {title}
            </h2>
            <p className="mt-1 text-[13.5px] text-muted-foreground">
              {subtitle}
            </p>
          </div>

          {children}
        </div>
      </main>

      <footer className="mt-6 flex items-center gap-2 text-[12px] text-muted-foreground">
        <span>© 2026 Smart Campus</span>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => setPolicyOpen('terms')}
          className="hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
        >
          Terms
        </button>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => setPolicyOpen('privacy')}
          className="hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
        >
          Privacy
        </button>
      </footer>

      <DialogPrimitive.Root
        open={policyOpen !== null}
        onOpenChange={(open) => {
          if (!open) setPolicyOpen(null);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px]" />
          <DialogPrimitive.Popup className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl outline-none">
            <DialogPrimitive.Title className="text-base font-semibold text-foreground">
              {policyOpen === 'terms' ? 'Terms of Use' : 'Privacy Notice'}
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              {policyOpen === 'terms'
                ? 'Smart Campus is provided for university students, facility staff, and administrators to report and resolve campus infrastructure issues responsibly.'
                : 'Your account details and submitted issue reports are stored securely in the university system solely for authentication, assignment routing, and resolution tracking.'}
            </DialogPrimitive.Description>
            <div className="mt-5 flex justify-end">
              <Button type="button" size="sm" onClick={() => setPolicyOpen(null)}>
                Close
              </Button>
            </div>
          </DialogPrimitive.Popup>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
