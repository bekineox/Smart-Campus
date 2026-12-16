'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { EASE_OUT, fadeUp, staggerContainer } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

function optimizeCloudinaryVideoUrl(rawUrl: string): string {
  const clean = rawUrl.trim();
  if (!clean) return '';
  const marker = '/video/upload/';
  if (!clean.includes('res.cloudinary.com') || !clean.includes(marker)) {
    return clean;
  }
  const [prefix, rest] = clean.split(marker);
  if (!rest || /^[^/]*(q_|f_|vc_)/i.test(rest)) {
    return clean;
  }
  return `${prefix}${marker}f_auto,q_auto:good,vc_auto/${rest}`;
}

function isLowBandwidthMode(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;
  if (!conn) return false;
  return Boolean(conn.saveData || conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g');
}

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
  meta: {
    videoUrl: '',
    videoPublicId: null as string | null,
  },
};

export function UnionHeroSection({
  openIssuesCount = 12,
  resolvedIssuesCount = 48,
}: {
  openIssuesCount?: number;
  resolvedIssuesCount?: number;
}) {
  const reduceMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const block = useUnionBlock('home', 'hero', DEFAULT_HERO);
  const [posterSettledUrl, setPosterSettledUrl] = useState<string | null>(null);
  const [readyVideoUrl, setReadyVideoUrl] = useState<string | null>(null);
  const [failedVideoUrl, setFailedVideoUrl] = useState<string | null>(null);
  const [lowBandwidth, setLowBandwidth] = useState(false);

  useEffect(() => {
    setLowBandwidth(isLowBandwidthMode());
  }, []);

  const rawVideoUrl = block.meta?.videoUrl?.trim() || '';
  const heroVideoUrl = optimizeCloudinaryVideoUrl(rawVideoUrl);
  const showHeroVideo = Boolean(
    heroVideoUrl && !reduceMotion && !lowBandwidth && failedVideoUrl !== heroVideoUrl
  );
  const isPosterSettled = posterSettledUrl === block.imageUrl;
  const isVideoReady = showHeroVideo && readyVideoUrl === heroVideoUrl;

  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete) {
      setPosterSettledUrl(block.imageUrl);
      return;
    }
    const timer = window.setTimeout(() => {
      setPosterSettledUrl((prev) => (prev === block.imageUrl ? prev : block.imageUrl));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [block.imageUrl]);

  useEffect(() => {
    if (!showHeroVideo || !isPosterSettled) return;
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => {
        // Autoplay may be blocked by browser policy
      });
    }
  }, [showHeroVideo, isPosterSettled, heroVideoUrl]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.03, 1.1]);
  const copyY = useTransform(scrollYProgress, [0, 1], ['0px', '-24px']);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.25]);

  return (
    <section
      ref={sectionRef}
      id="home"
      aria-labelledby="hero-heading"
      className="relative flex min-h-[760px] flex-col justify-end overflow-hidden bg-[#09090D] text-white lg:min-h-screen"
    >
      <motion.div
        style={reduceMotion ? undefined : { y: bgY, scale: bgScale }}
        initial={reduceMotion ? false : { opacity: 1, scale: 1.04 }}
        animate={{ opacity: 1, scale: 1.01 }}
        transition={{ duration: 0.9, ease: EASE_OUT }}
        className="absolute inset-0 will-change-transform"
      >
        <img
          ref={imgRef}
          src={block.imageUrl}
          alt={block.imageAlt}
          loading="eager"
          decoding="async"
          fetchPriority="high"
          onLoad={() => setPosterSettledUrl(block.imageUrl)}
          onError={() => setPosterSettledUrl(block.imageUrl)}
          className="h-full w-full object-cover opacity-65"
        />
        {showHeroVideo && (
          <video
            ref={videoRef}
            key={heroVideoUrl}
            src={heroVideoUrl}
            poster={block.imageUrl}
            autoPlay={isPosterSettled}
            loop
            muted
            playsInline
            preload={isPosterSettled ? 'auto' : 'none'}
            aria-hidden="true"
            onCanPlayThrough={() => setReadyVideoUrl(heroVideoUrl)}
            onPlaying={() => setReadyVideoUrl(heroVideoUrl)}
            onTimeUpdate={(e) => {
              if (e.currentTarget.currentTime > 0) {
                setReadyVideoUrl(heroVideoUrl);
              }
            }}
            onError={() => setFailedVideoUrl(heroVideoUrl)}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover opacity-65 transition-opacity duration-700 ${
              isVideoReady ? 'opacity-65' : 'opacity-0'
            }`}
          />
        )}
      </motion.div>

      {/* Architectural Obsidian gradient + subtle Fluent Azure ambient halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#09090D]/55 to-[#09090D]/40"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-80 bg-[radial-gradient(ellipse_70%_60%_at_50%_100%,rgba(59,130,246,0.12),transparent)]"
      />

      <motion.div
        style={reduceMotion ? undefined : { y: copyY, opacity: copyOpacity }}
        className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-32 pb-12 will-change-transform md:px-10 md:pb-16"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          animate="visible"
          variants={staggerContainer}
          className="flex max-w-3xl flex-col gap-5"
        >
          <motion.span
            variants={fadeUp}
            className="inline-flex w-fit items-center gap-2 rounded-md border border-white/15 bg-[#14141A]/75 px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-200 backdrop-blur-xl"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#60A5FA] motion-safe:animate-pulse" aria-hidden="true" />
            {block.eyebrow}
          </motion.span>

          <motion.h1
            id="hero-heading"
            variants={fadeUp}
            className="text-balance text-[40px] leading-[1.06] font-semibold tracking-tight text-white sm:text-[54px] md:text-[64px]"
          >
            {block.headline}
          </motion.h1>

          <motion.p
            variants={fadeUp}
            className="max-w-xl text-pretty text-[17px] leading-relaxed text-zinc-300"
          >
            {block.subheadline}
          </motion.p>

          <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href={block.ctaHref}
              className="pressable inline-flex h-10 items-center justify-center rounded-md bg-white px-6 text-[13.5px] font-semibold text-[#09090D] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] transition-colors duration-150 hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
            >
              {block.ctaLabel}
            </a>
            <a
              href={block.secondaryCtaHref}
              className="pressable inline-flex h-10 items-center justify-center rounded-md border border-white/15 bg-[#14141A]/75 px-6 text-[13.5px] font-medium text-white backdrop-blur-xl transition-colors duration-150 hover:border-white/30 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {block.secondaryCtaLabel}
            </a>
          </motion.div>
        </motion.div>

        {/* Live Campus Telemetry Strip (Vercel × Render unified border-grid) */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(8px)' }}
          animate={{ opacity: 1, transform: 'translateY(0px)' }}
          transition={{ duration: 0.5, delay: 0.2, ease: EASE_OUT }}
          className="mt-10 grid grid-cols-2 divide-x divide-y divide-white/10 overflow-hidden rounded-lg border border-white/10 bg-[#111116]/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl sm:grid-cols-4 sm:divide-y-0"
        >
          <div className="px-4 py-3">
            <p className="font-mono text-[10.5px] uppercase tracking-wider text-zinc-400">Campus Network</p>
            <p className="mt-1 font-mono text-[15px] font-semibold tabular-nums text-white">6 Campuses Live</p>
          </div>
          <div className="px-4 py-3">
            <p className="font-mono text-[10.5px] uppercase tracking-wider text-zinc-400">Active Cases</p>
            <p className="mt-1 flex items-center gap-2 font-mono text-[15px] font-semibold tabular-nums text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-[#60A5FA] motion-safe:animate-pulse" aria-hidden="true" />
              {openIssuesCount} Open
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="font-mono text-[10.5px] uppercase tracking-wider text-zinc-400">Resolved Fixes</p>
            <p className="mt-1 font-mono text-[15px] font-semibold tabular-nums text-emerald-400">{resolvedIssuesCount} Verified</p>
          </div>
          <div className="flex items-center justify-between px-4 py-3">
            <div>
              <p className="font-mono text-[10.5px] uppercase tracking-wider text-zinc-400">Campus Care SLA</p>
              <p className="mt-1 font-mono text-[15px] font-semibold text-white">Real-time SSE</p>
            </div>
            <a
              href="#about"
              className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[10.5px] text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              Explore ↓
            </a>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
