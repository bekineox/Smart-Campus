'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDownRight, ArrowRight, Pause, Play, ShieldCheck } from 'lucide-react';
import { fadeUp, staggerContainer } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

interface UnionHeroSectionProps {
  openIssuesCount?: number;
  resolvedIssuesCount?: number;
}

const DEFAULT_VIDEO_SRC =
  process.env.NEXT_PUBLIC_CAMPUS_HERO_VIDEO_URL || '/videos/amu-campus.mp4';

const DEFAULT_HERO = {
  eyebrow: 'Arba Minch University · Student Union',
  headline: 'Where voices become a force.',
  subheadline: 'A community built on representation, opportunity and the power of students.',
  ctaLabel: 'Discover the Union',
  ctaHref: '#about',
  secondaryCtaLabel: 'Explore Our Community',
  secondaryCtaHref: '#community',
  imageUrl: '/images/union/hero-campus.jpg',
  imageAlt: 'Arba Minch University main campus courtyard and architecture',
};

export function UnionHeroSection({
  openIssuesCount = 12,
  resolvedIssuesCount = 48,
}: UnionHeroSectionProps) {
  const reduceMotion = useReducedMotion();
  const block = useUnionBlock('home', 'hero', DEFAULT_HERO);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const metaVideoUrl =
    typeof block.metaJson?.videoUrl === 'string' && block.metaJson.videoUrl.trim()
      ? block.metaJson.videoUrl.trim()
      : null;
  const videoSrc = metaVideoUrl || DEFAULT_VIDEO_SRC;
  const showVideo = !reduceMotion && !videoFailed;

  const togglePlayback = () => {
    const videoEl = videoRef.current;
    const nextPaused = !isPaused;
    setIsPaused(nextPaused);
    if (!videoEl || !showVideo) return;

    try {
      if (nextPaused) {
        videoEl.pause();
      } else {
        const playPromise = videoEl.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            // Browser autoplay blocked or source unavailable; keep poster image visible
          });
        }
      }
    } catch {
      // Ignore environments without HTMLMediaElement playback support
    }
  };

  return (
    <section
      id="home"
      aria-labelledby="hero-heading"
      className="relative flex min-h-[860px] flex-col justify-end overflow-hidden bg-[#0B1726] text-white lg:min-h-screen"
    >
      {/* Fallback / Poster Campus Photography (renders immediately and stays accessible) */}
      <img
        src={block.imageUrl}
        alt={block.imageAlt}
        className="absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* University Campus Background Video Layer */}
      {showVideo && (
        <video
          ref={videoRef}
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
            videoReady ? 'opacity-100' : 'opacity-0'
          }`}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={block.imageUrl}
          aria-hidden="true"
          onCanPlay={() => setVideoReady(true)}
          onError={() => {
            setVideoFailed(true);
            setVideoReady(false);
          }}
        >
          <source src={videoSrc} type="video/mp4" />
        </video>
      )}

      {/* Multi-stop Architectural Scrims for WCAG AA Contrast over Motion */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#0B1726] via-[#0B1726]/65 to-[#0B1726]/35"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#0B1726]/85 via-[#0B1726]/40 to-transparent"
      />

      {/* Main Hero Editorial Content */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-36 pb-10 md:px-12 md:pb-14">
        <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
          <motion.div
            initial={reduceMotion ? false : 'hidden'}
            animate="visible"
            variants={staggerContainer}
            className="flex flex-col gap-6 lg:col-span-8"
          >
            <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#0B1726]/65 px-3.5 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#FFEDE3] backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C88A55]" aria-hidden="true" />
                <span>{block.eyebrow}</span>
              </span>
              <span className="hidden items-center gap-1.5 text-[12px] font-medium text-[#F4F0E8]/75 sm:inline-flex">
                <ShieldCheck className="h-3.5 w-3.5 text-[#C88A55]" aria-hidden="true" />
                <span>6 Campuses · Official Student Portal</span>
              </span>
            </motion.div>

            <motion.h1
              id="hero-heading"
              variants={fadeUp}
              className="font-display text-balance text-[42px] leading-[1.08] font-medium tracking-[-0.025em] text-white sm:text-[56px] md:text-[72px] md:leading-[1.04]"
            >
              {block.headline}
            </motion.h1>

            <motion.p
              variants={fadeUp}
              className="max-w-xl text-pretty text-[17px] leading-[27px] text-[#F4F0E8]/90 md:text-[19px] md:leading-[30px]"
            >
              {block.subheadline}
            </motion.p>

            <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-3.5 pt-2">
              <a
                href={block.ctaHref}
                className="pressable inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#C88A55] px-7 py-3.5 text-[14px] leading-5 font-semibold tracking-[0.2px] text-[#0B1726] transition-colors duration-150 hover:bg-[#D99B66] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C88A55] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1726]"
              >
                <span>{block.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>

              <a
                href={block.secondaryCtaHref}
                className="pressable inline-flex items-center justify-center rounded-[4px] border border-white/30 bg-white/10 px-7 py-3.5 text-[14px] leading-5 font-medium tracking-[0.2px] text-white backdrop-blur-sm transition-colors duration-150 hover:border-white hover:bg-white hover:text-[#0B1726] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {block.secondaryCtaLabel}
              </a>

              <Link
                href="/services/report-issue"
                className="inline-flex items-center gap-1.5 px-3 py-3 text-[13.5px] font-medium text-[#F4F0E8] underline decoration-[#C88A55]/70 underline-offset-4 transition-colors duration-150 hover:text-[#C88A55]"
              >
                <span>Report a Concern</span>
                <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </motion.div>
          </motion.div>

          {/* Compact Campus Spotlight Pill on Desktop */}
          <motion.div
            initial={reduceMotion ? false : 'hidden'}
            animate="visible"
            variants={fadeUp}
            className="hidden lg:col-span-4 lg:flex lg:justify-end"
          >
            <div className="w-full max-w-xs rounded-[6px] border border-white/15 bg-[#0B1726]/70 p-5 backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C88A55]">
                  Campus Pulse
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#BFEFD9]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1CA88A]" aria-hidden="true" />
                  Live
                </span>
              </div>
              <p className="mt-3 text-[13.5px] leading-5 text-[#F4F0E8]/85">
                Direct student governance, transparent Campus Care tracking, and 45+ active
                societies across all Arba Minch campuses.
              </p>
              <div className="mt-4 flex items-center justify-between text-[12px] text-[#F4F0E8]/75">
                <span>Main · Chamo · Abaya · Kulfo</span>
                <Link
                  href="/services/track-concerns"
                  className="font-medium text-[#C88A55] hover:underline"
                >
                  Live board →
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Bottom Telemetry & Media Control Strip */}
      <div className="relative z-10 border-t border-white/15 bg-[#0B1726]/75 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4 md:px-12">
          <dl className="flex flex-wrap items-center gap-x-8 gap-y-2 text-[13px]">
            <div className="flex items-baseline gap-2">
              <dt className="text-[#F4F0E8]/70">Resolved Campus Care</dt>
              <dd className="font-semibold tabular-nums text-white">{resolvedIssuesCount}</dd>
            </div>
            <div className="hidden h-3.5 w-px bg-white/15 sm:block" aria-hidden="true" />
            <div className="flex items-baseline gap-2">
              <dt className="text-[#F4F0E8]/70">Active Cases</dt>
              <dd className="font-semibold tabular-nums text-[#C88A55]">{openIssuesCount}</dd>
            </div>
            <div className="hidden h-3.5 w-px bg-white/15 sm:block" aria-hidden="true" />
            <div className="flex items-baseline gap-2">
              <dt className="text-[#F4F0E8]/70">Student Organizations</dt>
              <dd className="font-semibold tabular-nums text-white">45+</dd>
            </div>
          </dl>

          <div className="flex items-center gap-4">
            {showVideo && (
              <button
                type="button"
                onClick={togglePlayback}
                aria-pressed={isPaused}
                aria-label={isPaused ? 'Play campus background video' : 'Pause campus background video'}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/20 bg-white/5 px-3 py-1.5 text-[11.5px] font-medium text-[#F4F0E8] transition-colors duration-150 hover:border-[#C88A55] hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C88A55]"
              >
                {isPaused ? (
                  <>
                    <Play className="h-3 w-3" aria-hidden="true" />
                    <span>Play Reel</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3 w-3" aria-hidden="true" />
                    <span>Pause Reel</span>
                  </>
                )}
              </button>
            )}

            <a
              href="#about"
              className="inline-flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#F4F0E8]/80 transition-colors duration-150 hover:text-[#C88A55]"
            >
              <span className="h-px w-6 bg-[#C88A55]" aria-hidden="true" />
              <span>Scroll to explore</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
