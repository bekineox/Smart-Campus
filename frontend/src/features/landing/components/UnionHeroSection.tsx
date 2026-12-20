'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { HeroBackdropScrim } from '@/features/landing/components/HeroBackdropScrim';
import { EASE_OUT, MOTION_DURATION, fadeUp, staggerContainer } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

export type HeroVideoQuality = 'medium' | 'normal' | 'original';

export function resolveHeroVideoUrl(
  rawUrl: string,
  quality: HeroVideoQuality = 'normal'
): string {
  const clean = rawUrl.trim();
  if (!clean) return '';
  if (quality === 'original') {
    return clean;
  }

  const marker = '/video/upload/';
  if (!clean.includes('res.cloudinary.com') || !clean.includes(marker)) {
    return clean;
  }

  const idx = clean.indexOf(marker);
  const prefix = clean.slice(0, idx);
  const rest = clean.slice(idx + marker.length);
  if (!rest || /^[^/]*(q_|f_|vc_|w_)/i.test(rest)) {
    return clean;
  }

  if (quality === 'medium') {
    return `${prefix}${marker}w_960,c_limit,f_auto,q_auto:eco,vc_auto/${rest}`;
  }
  return `${prefix}${marker}w_1600,c_limit,f_auto,q_auto:good,vc_auto/${rest}`;
}

export function deriveCloudinaryVideoPosterUrl(rawUrl: string): string {
  const clean = rawUrl.trim();
  const marker = '/video/upload/';
  if (!clean.includes('res.cloudinary.com') || !clean.includes(marker)) {
    return '';
  }
  const idx = clean.indexOf(marker);
  const prefix = clean.slice(0, idx);
  const rest = clean.slice(idx + marker.length);
  if (!rest) return '';
  const jpgRest = /\.(mp4|webm|mov|m4v|ogv)(\?.*)?$/i.test(rest)
    ? rest.replace(/\.(mp4|webm|mov|m4v|ogv)(\?.*)?$/i, '.jpg')
    : `${rest}.jpg`;
  if (/^[^/]*(so_|f_|q_|w_)/i.test(jpgRest)) {
    return `${prefix}${marker}${jpgRest}`;
  }
  return `${prefix}${marker}so_0,f_jpg,q_auto:good,w_1920/${jpgRest}`;
}

interface NetworkInfoLike {
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
}

function getNetworkInfo(): NetworkInfoLike | null {
  if (typeof navigator === 'undefined') return null;
  return (navigator as Navigator & { connection?: NetworkInfoLike }).connection ?? null;
}

function isLowBandwidthMode(): boolean {
  const conn = getNetworkInfo();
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
  imageUrl: '/images/union/about-hero.jpg',
  imageAlt: 'Arba Minch University main campus courtyard and architecture',
  meta: {
    videoUrl: '',
    videoPublicId: null as string | null,
  },
};

const EMERGENCY_LOCAL_POSTER = '/images/union/about-hero.jpg';
const MISSING_LEGACY_HERO_IMAGE = '/images/union/hero-campus.jpg';

function normalizeHeroPosterUrl(rawUrl: string | undefined | null): string {
  const clean = rawUrl?.trim() || '';
  if (!clean || clean === MISSING_LEGACY_HERO_IMAGE) return '';
  return clean;
}

export function UnionHeroSection({
  openIssuesCount = null,
  resolvedIssuesCount = null,
}: {
  openIssuesCount?: number | null;
  resolvedIssuesCount?: number | null;
}) {
  const reduceMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const block = useUnionBlock('home', 'hero', DEFAULT_HERO);
  const [posterSettledUrl, setPosterSettledUrl] = useState<string | null>(null);
  const [posterBrokenUrl, setPosterBrokenUrl] = useState<string | null>(null);
  const [posterErrorStage, setPosterErrorStage] = useState<{ src: string; stage: number }>({
    src: '',
    stage: 0,
  });
  const [videoQuality, setVideoQuality] = useState<HeroVideoQuality>('normal');
  const [readyVideoUrl, setReadyVideoUrl] = useState<string | null>(null);
  const [failedVideoUrl, setFailedVideoUrl] = useState<string | null>(null);
  const [lowBandwidth, setLowBandwidth] = useState(false);

  useEffect(() => {
    const lowBw = isLowBandwidthMode();
    setLowBandwidth(lowBw);

    const conn = getNetworkInfo();
    if (conn?.effectiveType === '3g' || lowBw) {
      setVideoQuality('medium');
    } else {
      setVideoQuality('normal');
    }
  }, []);

  const rawVideoUrl = block.meta?.videoUrl?.trim() || '';
  const cloudinaryPoster = deriveCloudinaryVideoPosterUrl(rawVideoUrl);
  const primaryPoster =
    normalizeHeroPosterUrl(block.imageUrl) || cloudinaryPoster || EMERGENCY_LOCAL_POSTER;
  const currentErrorStage = posterErrorStage.src === primaryPoster ? posterErrorStage.stage : 0;

  const resolvedPosterUrl =
    currentErrorStage === 0
      ? primaryPoster
      : currentErrorStage === 1 && cloudinaryPoster && cloudinaryPoster !== primaryPoster
        ? cloudinaryPoster
        : EMERGENCY_LOCAL_POSTER;

  const heroVideoUrl = resolveHeroVideoUrl(rawVideoUrl, videoQuality);
  const showHeroVideo = Boolean(
    heroVideoUrl &&
      !reduceMotion &&
      !lowBandwidth &&
      failedVideoUrl !== heroVideoUrl
  );
  const isPosterSettled = posterSettledUrl === resolvedPosterUrl;
  const isVideoReady = showHeroVideo && readyVideoUrl === heroVideoUrl;

  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete) {
      setPosterSettledUrl(resolvedPosterUrl);
      return;
    }
    const timer = window.setTimeout(() => {
      setPosterSettledUrl((prev) => (prev === resolvedPosterUrl ? prev : resolvedPosterUrl));
    }, 350);
    return () => window.clearTimeout(timer);
  }, [resolvedPosterUrl]);

  useEffect(() => {
    if (!showHeroVideo || !isPosterSettled) return;
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      try {
        const playResult = video.play?.();
        if (playResult && typeof playResult.catch === 'function') {
          void playResult.catch(() => {
            // Autoplay may be blocked by browser policy
          });
        }
      } catch {
        // Ignore unimplemented or blocked media playback
      }
    }
  }, [showHeroVideo, isPosterSettled, heroVideoUrl]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.06]);
  const copyY = useTransform(scrollYProgress, [0, 1], ['0px', '-24px']);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.25]);

  return (
    <section
      ref={sectionRef}
      id="home"
      aria-labelledby="hero-heading"
      className="relative flex min-h-[760px] flex-col justify-end overflow-hidden bg-[#142438] text-white lg:min-h-screen"
    >
      <motion.div
        style={reduceMotion ? undefined : { y: bgY, scale: bgScale }}
        initial={reduceMotion ? false : { opacity: 1, scale: 1 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.9, ease: EASE_OUT }}
        className="absolute inset-0 will-change-transform"
      >
        <img
          ref={imgRef}
          src={resolvedPosterUrl}
          alt={block.imageAlt}
          loading="eager"
          decoding="async"
          fetchPriority="high"
          onLoad={() => {
            setPosterBrokenUrl(null);
            setPosterSettledUrl(resolvedPosterUrl);
          }}
          onError={() => {
            setPosterBrokenUrl(resolvedPosterUrl);
            setPosterErrorStage((prev) => {
              const prevStage = prev.src === primaryPoster ? prev.stage : 0;
              return prevStage < 2 ? { src: primaryPoster, stage: prevStage + 1 } : prev;
            });
            setPosterSettledUrl(resolvedPosterUrl);
          }}
          className={`h-full w-full select-none object-cover text-transparent saturate-[1.06] contrast-[1.04] transition-opacity duration-300 ${
            posterBrokenUrl === resolvedPosterUrl ? 'opacity-0' : 'opacity-100'
          }`}
        />
        {showHeroVideo && (
          <video
            ref={videoRef}
            key={heroVideoUrl}
            src={heroVideoUrl}
            poster={resolvedPosterUrl}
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
            onError={() => {
              if (videoQuality === 'original') {
                setVideoQuality('normal');
              } else {
                setFailedVideoUrl(heroVideoUrl);
              }
            }}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
              isVideoReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
      </motion.div>

      <HeroBackdropScrim />

      <motion.div
        style={reduceMotion ? undefined : { y: copyY, opacity: copyOpacity }}
        className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-32 pb-12 will-change-transform md:px-10 md:pb-16"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <motion.div
            initial={reduceMotion ? false : 'hidden'}
            animate="visible"
            variants={staggerContainer}
            className="flex max-w-3xl flex-col gap-5"
          >
            <motion.span
              variants={fadeUp}
              className="inline-flex w-fit items-center gap-2 rounded-md border border-white/20 bg-[#0B1C30]/65 px-3 py-1 font-mono text-[12px] font-semibold uppercase tracking-[0.12em] text-[#FFEDE3] backdrop-blur-md"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#B98256] motion-safe:animate-pulse" aria-hidden="true" />
              {block.eyebrow}
            </motion.span>

            <motion.h1
              id="hero-heading"
              variants={fadeUp}
              className="text-balance text-[40px] leading-[1.06] font-semibold tracking-tight text-white drop-shadow-[0_2px_20px_rgba(7,19,34,0.55)] sm:text-[54px] md:text-[64px]"
            >
              {block.headline}
            </motion.h1>

            <motion.p
              variants={fadeUp}
              className="max-w-xl text-pretty text-[17px] leading-relaxed text-[#F4F0E8]/95 drop-shadow-[0_1px_12px_rgba(7,19,34,0.6)]"
            >
              {block.subheadline}
            </motion.p>

            <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={block.ctaHref}
                className="pressable inline-flex h-10 items-center justify-center rounded-md bg-[#B98256] px-6 text-[13.5px] font-semibold text-[#142438] shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] transition-colors duration-150 hover:bg-[#83542C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
              >
                {block.ctaLabel}
              </a>
              <a
                href={block.secondaryCtaHref}
                className="pressable inline-flex h-10 items-center justify-center rounded-md border border-white/35 bg-[#0B1C30]/55 px-6 text-[13.5px] font-medium text-white backdrop-blur-md transition-colors duration-150 hover:border-white hover:bg-white hover:text-[#142438] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F0E8]"
              >
                {block.secondaryCtaLabel}
              </a>
            </motion.div>
          </motion.div>
        </div>

        {/* Live Campus Telemetry Strip in original Midnight Navy + Warm Bronze palette */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(8px)' }}
          animate={{ opacity: 1, transform: 'translateY(0px)' }}
          transition={{ duration: MOTION_DURATION.reveal, delay: MOTION_DURATION.base, ease: EASE_OUT }}
          className="mt-10 grid grid-cols-2 divide-x divide-y divide-white/10 overflow-hidden rounded-lg border border-white/15 bg-[#071322]/75 shadow-[0_20px_50px_rgba(4,12,24,0.45),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-md sm:grid-cols-4 sm:divide-y-0"
        >
          <div className="px-4 py-3">
            <p className="font-mono text-[12px] uppercase tracking-wider text-[#F4F0E8]/65">Campus Network</p>
            <p className="mt-1 font-mono text-[15px] font-semibold tabular-nums text-white">6 Campuses Live</p>
          </div>
          <div className="px-4 py-3">
            <p className="font-mono text-[12px] uppercase tracking-wider text-[#F4F0E8]/65">Active Cases</p>
            <p className="mt-1 flex items-center gap-2 font-mono text-[15px] font-semibold tabular-nums text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B98256] motion-safe:animate-pulse" aria-hidden="true" />
              {openIssuesCount !== null ? `${openIssuesCount} Open` : '—'}
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="font-mono text-[12px] uppercase tracking-wider text-[#F4F0E8]/65">Resolved Fixes</p>
            <p className="mt-1 font-mono text-[15px] font-semibold tabular-nums text-[#F4F0E8]">
              {resolvedIssuesCount !== null ? `${resolvedIssuesCount} Verified` : '—'}
            </p>
          </div>
          <div className="flex items-center justify-between px-4 py-3">
            <div>
              <p className="font-mono text-[12px] uppercase tracking-wider text-[#F4F0E8]/65">Campus Care SLA</p>
              <p className="mt-1 font-mono text-[15px] font-semibold text-white">Live Tracking</p>
            </div>
            <a
              href="#about"
              className="rounded-md border border-[#38485D] bg-[#223146] px-2.5 py-1 font-mono text-[12px] text-[#F4F0E8] transition-colors hover:border-[#B98256] hover:text-[#B98256]"
            >
              Explore ↓
            </a>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
