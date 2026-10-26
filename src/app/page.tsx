'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { GraduationCap } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* ── Navbar ── */}
      <nav className="fixed top-0 w-full z-50 border-b border-border bg-card" aria-label="Main Navigation">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-semibold text-lg text-foreground tracking-tight">Smart Campus</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/student/dashboard">
              <Button variant="outline" className="text-sm font-semibold border-emerald-500/30 text-emerald-700 bg-emerald-50 hover:bg-emerald-100">
                Student Portal
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="ghost" className="text-sm font-medium">
                Sign In
              </Button>
            </Link>
            <Link href="/register">
              <Button className="text-sm font-medium">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      <main>
      {/* ── Hero ── */}
      <section className="pt-32 pb-24 px-6 border-b border-border" aria-labelledby="hero-heading">
        <div className="max-w-4xl mx-auto text-center">
          <h1 id="hero-heading" className="text-4xl md:text-5xl lg:text-6xl font-semibold tracking-tight text-foreground leading-[1.1] mx-auto">
            Report Campus Issues.
            <br />
            <span className="text-muted-foreground">Get Them Resolved.</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto mt-6 leading-relaxed">
            The official platform for reporting facility issues across campus.
            Track progress in real-time and vote on what matters most.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10">
            <Link href="/student/dashboard">
              <Button size="lg" className="w-full sm:w-auto text-base bg-emerald-600 hover:bg-emerald-700 shadow-md">
                🎓 Open Student Interface (New UI)
              </Button>
            </Link>
            <Link href="/register">
              <Button size="lg" variant="outline" className="w-full sm:w-auto text-base">
                Report an Issue
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="ghost" className="w-full sm:w-auto text-base">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Feature Grid ── */}
      <section className="py-24 px-6 bg-background" aria-labelledby="features-heading">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 id="features-heading" className="text-3xl font-semibold tracking-tight text-foreground">Built for transparency</h2>
            <p className="text-muted-foreground mt-4 text-lg">Report, track, and resolve with speed and accountability.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-12">
            {[
              { title: 'Lightning Fast', desc: 'Report issues in under 30 seconds with our streamlined forms.' },
              { title: 'Real-time Tracking', desc: 'Watch your reported issues move through the pipeline live.' },
              { title: 'Verified & Secure', desc: 'University-grade authentication keeps your data safe.' },
              { title: 'Location Tagging', desc: 'Pin exact locations — dorms, classrooms, blocks, floors.' },
              { title: 'Community Voting', desc: 'Upvote issues that affect you to prioritize what matters.' },
              { title: 'Instant Alerts', desc: 'Get notified the moment your issue status changes.' },
            ].map((f, i) => (
              <div key={i} className="flex flex-col border-t border-border pt-6">
                <h3 className="text-lg font-semibold text-foreground mb-2 tracking-tight">{f.title}</h3>
                <p className="text-base text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-24 px-6 border-t border-border bg-secondary/30" aria-labelledby="cta-heading">
        <div className="max-w-2xl mx-auto text-center">
          <h2 id="cta-heading" className="text-3xl font-semibold tracking-tight text-foreground mb-4">Ready to make a difference?</h2>
          <p className="text-muted-foreground text-lg mb-8">Join hundreds of students and staff already using Smart Campus to keep our facilities in top shape.</p>
          <Link href="/register">
            <Button size="lg" className="text-base px-8">
              Create Your Account
            </Button>
          </Link>
        </div>
      </section>

      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-border py-8 px-6" aria-label="Footer">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-primary flex items-center justify-center">
              <GraduationCap className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-[14px] text-foreground">Smart Campus</span>
          </div>
          <p className="text-[13px] text-muted-foreground">© 2026 Smart Campus. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
