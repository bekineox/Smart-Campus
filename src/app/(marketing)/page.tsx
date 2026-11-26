import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  MapPin,
  ShieldCheck,
  ThumbsUp,
  Wrench,
  Zap,
} from 'lucide-react';

const PORTAL_CARDS = [
  {
    role: 'Student Portal',
    title: 'Report & Verify',
    description:
      'Submit facility issues in seconds with photos and building pins, upvote campus-wide problems, and verify repairs.',
    icon: GraduationCap,
    iconStyle: 'bg-[#EBF3FF] text-[#1D63DC] dark:bg-blue-500/15 dark:text-blue-400',
  },
  {
    role: 'Department Portal',
    title: 'Triage & Resolve',
    description:
      'Receive routed tickets ranked by student impact, assign technicians, post progress updates, and upload completion photos.',
    icon: Wrench,
    iconStyle: 'bg-[#FEF6E6] text-[#D97706] dark:bg-amber-500/15 dark:text-amber-400',
  },
  {
    role: 'Admin Portal',
    title: 'Oversee Operations',
    description:
      'Monitor SLA performance, manage departments and staff permissions, broadcast announcements, and audit platform activity.',
    icon: ShieldCheck,
    iconStyle: 'bg-[#F3EEFF] text-[#7C3AED] dark:bg-violet-500/15 dark:text-violet-400',
  },
];

const WORKFLOW_PREVIEW = [
  {
    id: '#WTR-1042',
    title: 'Main Library AC & Water Leak',
    location: 'North Hall · Floor 2',
    status: 'In Progress',
    badgeClass: 'bg-[var(--color-status-progress)] text-[var(--color-status-progress-fg)]',
    votes: 48,
  },
  {
    id: '#ELE-1039',
    title: 'Dormitory Block B Corridor Lighting',
    location: 'West Residence · Wing B',
    status: 'Verification',
    badgeClass: 'bg-[var(--color-status-verification)] text-[var(--color-status-verification-fg)]',
    votes: 31,
  },
  {
    id: '#CLS-1035',
    title: 'Lecture Hall 204 Projector Calibration',
    location: 'Engineering Block · Room 204',
    status: 'Resolved',
    badgeClass: 'bg-[var(--color-status-resolved)] text-[var(--color-status-resolved-fg)]',
    votes: 19,
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* ── Navbar ── */}
      <nav
        className="fixed top-0 z-50 w-full border-b border-border/80 bg-card/85 backdrop-blur-md"
        aria-label="Main Navigation"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-b from-[#1E6AD8] to-[#145DD0] shadow-xs">
              <GraduationCap className="h-5 w-5 text-white" aria-hidden="true" />
            </div>
            <span className="text-lg font-bold tracking-tight text-foreground">
              Smart Campus
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" className="text-sm font-medium">
                Sign In
              </Button>
            </Link>
            <Link href="/register">
              <Button className="text-sm font-semibold">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      <main>
        {/* ── Hero ── */}
        <section
          className="border-b border-border bg-gradient-to-b from-[#EEF4FF] via-[#F6F8FC] to-background px-6 pt-28 pb-20 dark:from-card dark:via-background dark:to-background"
          aria-labelledby="hero-heading"
        >
          <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="text-center lg:text-left">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#D5E4FF] bg-card px-3.5 py-1 text-xs font-semibold text-primary shadow-2xs dark:border-border">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Campus Facilities & Maintenance Platform
              </div>
              <h1
                id="hero-heading"
                className="text-4xl font-bold leading-[1.1] tracking-tight text-foreground md:text-5xl lg:text-[54px]"
              >
                Report Campus Issues.
                <br />
                <span className="text-primary">Get Them Resolved.</span>
              </h1>
              <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground lg:mx-0">
                The unified platform for reporting facility issues across campus, prioritizing by real
                student impact, and tracking resolution from report to verified completion.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row lg:justify-start">
                <Link href="/register" className="w-full sm:w-auto">
                  <Button size="lg" className="w-full text-base font-semibold sm:w-auto">
                    Report an Issue
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
                <Link href="/login" className="w-full sm:w-auto">
                  <Button size="lg" variant="outline" className="w-full bg-card text-base sm:w-auto">
                    Sign In
                  </Button>
                </Link>
              </div>
            </div>

            {/* Live Workflow Preview Card */}
            <div className="rounded-2xl border border-[#D5E4FF] bg-card p-5 shadow-card-hover dark:border-border">
              <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Live Issue Pipeline
                  </p>
                  <p className="text-sm font-bold text-foreground">Campus Operations Feed</p>
                </div>
                <span className="rounded-full bg-[var(--color-status-resolved)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-status-resolved-fg)]">
                  94% SLA On-Time
                </span>
              </div>

              <div className="space-y-3">
                {WORKFLOW_PREVIEW.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-background/70 p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-medium text-muted-foreground">
                        {item.id}
                      </p>
                      <p className="truncate text-sm font-semibold text-foreground">{item.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{item.location}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${item.badgeClass}`}
                      >
                        {item.status}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                        <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                        {item.votes} votes
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── Three Portals Showcase ── */}
        <section className="bg-background px-6 py-20" aria-labelledby="portals-heading">
          <div className="mx-auto max-w-6xl">
            <div className="mb-12 text-center">
              <h2 id="portals-heading" className="text-3xl font-bold tracking-tight text-foreground">
                One platform, three dedicated portals
              </h2>
              <p className="mt-3 text-base text-muted-foreground">
                Built to keep students, maintenance teams, and campus administrators aligned.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {PORTAL_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.role}
                    className="rounded-xl border border-border bg-card p-6 shadow-card transition-shadow hover:shadow-card-hover"
                  >
                    <div
                      className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${card.iconStyle}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                      {card.role}
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-foreground">{card.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {card.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Feature Grid ── */}
        <section
          className="border-t border-border bg-card px-6 py-20"
          aria-labelledby="features-heading"
        >
          <div className="mx-auto max-w-6xl">
            <div className="mb-14 text-center">
              <h2 id="features-heading" className="text-3xl font-bold tracking-tight text-foreground">
                Built for transparency & speed
              </h2>
              <p className="mt-3 text-base text-muted-foreground">
                Every workflow step is tracked, measurable, and verifiable.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: Zap,
                  title: 'Lightning Fast Reporting',
                  desc: 'Report issues in under 30 seconds with guided 3-step forms and duplicate checks.',
                },
                {
                  icon: ClipboardCheck,
                  title: 'Real-Time Lifecycle',
                  desc: 'Follow every ticket from Reported and Assigned through In Progress to Student Verification.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Verified & Secure',
                  desc: 'Google OAuth sign-in, HttpOnly JWT sessions, and role-based portal permissions.',
                },
                {
                  icon: MapPin,
                  title: 'Exact Location Pinning',
                  desc: 'Pin dormitories, classrooms, blocks, and GPS coordinates for faster field dispatch.',
                },
                {
                  icon: ThumbsUp,
                  title: 'Impact-Driven Priority',
                  desc: 'Upvote and mark affected areas so high-impact campus issues rise to the top.',
                },
                {
                  icon: Bell,
                  title: 'Instant Status Alerts',
                  desc: 'Receive live Server-Sent Event notifications whenever an issue status changes.',
                },
              ].map((f) => {
                const Icon = f.icon;
                return (
                  <div key={f.title} className="flex flex-col border-t border-border pt-6">
                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <h3 className="mb-1.5 text-base font-bold tracking-tight text-foreground">
                      {f.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section
          className="border-t border-border bg-gradient-to-r from-[#EEF4FF] via-[#E6F0FF] to-[#DCE9FF] px-6 py-20 dark:from-secondary/40 dark:via-secondary/30 dark:to-secondary/40"
          aria-labelledby="cta-heading"
        >
          <div className="mx-auto max-w-2xl text-center">
            <h2 id="cta-heading" className="mb-4 text-3xl font-bold tracking-tight text-foreground">
              Ready to make a difference?
            </h2>
            <p className="mb-8 text-base text-muted-foreground">
              Join students and facility teams using Smart Campus to keep university infrastructure running smoothly.
            </p>
            <Link href="/register">
              <Button size="lg" className="px-8 text-base font-semibold">
                Create Your Account
              </Button>
            </Link>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-border bg-card px-6 py-8" aria-label="Footer">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-primary">
              <GraduationCap className="h-4 w-4 text-white" aria-hidden="true" />
            </div>
            <span className="text-[14px] font-semibold text-foreground">Smart Campus</span>
          </div>
          <p className="text-[13px] text-muted-foreground">
            © 2026 Smart Campus. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
