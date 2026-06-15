'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  GraduationCap,
  ArrowRight,
  Zap,
  BarChart3,
  ShieldCheck,
  MapPin,
  ThumbsUp,
  Bell,
} from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* ── Navbar ── */}
      <nav className="fixed top-0 w-full z-50 border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-[16px] text-foreground">Smart Campus</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" className="text-[14px] font-medium h-9">
                Sign In
              </Button>
            </Link>
            <Link href="/register">
              <Button className="text-[14px] font-medium h-9 rounded-lg">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-6xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-[13px] font-medium mb-6">
            <Zap className="w-3.5 h-3.5" />
            Now live for all campus students & staff
          </div>
          <h1 className="text-[40px] md:text-[56px] font-extrabold tracking-tight text-foreground leading-[1.1] max-w-3xl mx-auto">
            Report Campus Issues.
            <br />
            <span className="text-primary">Get Them Resolved.</span>
          </h1>
          <p className="text-[17px] text-muted-foreground max-w-xl mx-auto mt-6 leading-relaxed">
            The official platform for reporting facility issues across campus.
            Track progress in real-time and vote on what matters most.
          </p>
          <div className="flex items-center justify-center gap-4 mt-10">
            <Link href="/register">
              <Button size="lg" className="h-12 px-8 rounded-lg text-[15px] font-semibold shadow-lg shadow-primary/25">
                Report an Issue <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="h-12 px-8 rounded-lg text-[15px] font-semibold">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Feature Grid ── */}
      <section className="py-20 px-6 bg-secondary/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-[28px] font-bold text-foreground">Why Smart Campus?</h2>
            <p className="text-muted-foreground mt-3 text-[15px]">Built for transparency, speed, and accountability.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Zap, title: 'Lightning Fast', desc: 'Report issues in under 30 seconds with our streamlined forms.' },
              { icon: BarChart3, title: 'Real-time Tracking', desc: 'Watch your reported issues move through the pipeline live.' },
              { icon: ShieldCheck, title: 'Verified & Secure', desc: 'University-grade authentication keeps your data safe.' },
              { icon: MapPin, title: 'Location Tagging', desc: 'Pin exact locations — dorms, classrooms, blocks, floors.' },
              { icon: ThumbsUp, title: 'Community Voting', desc: 'Upvote issues that affect you to prioritize what matters.' },
              { icon: Bell, title: 'Instant Alerts', desc: 'Get notified the moment your issue status changes.' },
            ].map((f, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-6 hover:shadow-md hover:-translate-y-0.5 transition-all group">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="text-[16px] font-semibold text-foreground mb-2">{f.title}</h3>
                <p className="text-[14px] text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20 px-6">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-[28px] font-bold text-foreground mb-4">Ready to make a difference?</h2>
          <p className="text-muted-foreground text-[15px] mb-8">Join hundreds of students and staff already using Smart Campus to keep our facilities in top shape.</p>
          <Link href="/register">
            <Button size="lg" className="h-12 px-10 rounded-lg text-[15px] font-semibold shadow-lg shadow-primary/25">
              Create Your Account <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-border py-8 px-6">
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
