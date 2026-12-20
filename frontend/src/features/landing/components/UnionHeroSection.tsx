'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Pause, Play } from 'lucide-react';
import { HeroBackdropScrim } from '@/features/landing/components/HeroBackdropScrim';
import { EASE_OUT, MOTION_DURATION, fadeUp, staggerContainer } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

export type HeroVideoQuality = 'medium' | 'normal' | 'original';

const HERO_VIDEO_QUALITY_STORAGE_KEY = 'amu_hero_video_quality';

const HERO_VIDEO_QUALITIES: ReadonlyArray<{
  id: HeroVideoQuality;
  label: string;
  hint: string;
}> = [
  { id: 'medium', label: 'Medium', hint: 'Lightweight fast stream (960px, data-friendly)' },
  { id: 'normal', label: 'Normal', hint: 'Balanced HD stream (1600px, auto-tuned)' },
  { id: 'original', label: 'Original', hint: '100% untouched original uploaded file' },
];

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

function isValidQuality(value: string | null): value is HeroVideoQuality {
  return value === 'medium' || value === 'normal' || value === 'original';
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

const EMERGENCY_LOCAL_POSTER = '/images/union/about-hero.jpg';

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
  const resumeTimeRef = useRef<number>(0);
  const block = useUnionBlock('home', 'hero', DEFAULT_HERO);
  const [posterSettledUrl, setPosterSettledUrl] = useState<string | null>(null);
  const [posterErrorStage, setPosterErrorStage] = useState<{ src: string; stage: number }>({
    src: '',
    stage: 0,
  });
  const [videoQuality, setVideoQuality] = useState<HeroVideoQuality>('normal');
  const [isVideoPaused, setIsVideoPaused] = useState(false);
  const [allowLowBandwidthVideo, setAllowLowBandwidthVideo] = useState(false);
  const [readyVideoUrl, setReadyVideoUrl] = useState<string | null>(null);
  const [failedVideoUrl, setFailedVideoUrl] = useState<string | null>(null);
  const [lowBandwidth, setLowBandwidth] = useState(false);

  useEffect(() => {
    const lowBw = isLowBandwidthMode();
    setLowBandwidth(lowBw);

    try {
      const saved = window.localStorage.getItem(HERO_VIDEO_QUALITY_STORAGE_KEY);
      if (isValidQuality(saved)) {
        setVideoQuality(saved);
        return;
      }
    } catch {
      // Ignore storage access issues
    }

    const conn = getNetworkInfo();
    if (conn?.effectiveType === '3g' || lowBw) {
      setVideoQuality('medium');
    } else {
      setVideoQuality('normal');
    }
  }, []);

  const rawVideoUrl = block.meta?.videoUrl?.trim() || '';
  const cloudinaryPoster = deriveCloudinaryVideoPosterUrl(rawVideoUrl);
  const primaryPoster = block.imageUrl?.trim() || cloudinaryPoster || EMERGENCY_LOCAL_POSTER;
  const currentErrorStage = posterErrorStage.src === primaryPoster ? posterErrorStage.stage : 0;

  const resolvedPosterUrl =
    currentErrorStage === 0
      ? primaryPoster
      : currentErrorStage === 1 && cloudinaryPoster && cloudinaryPoster !== primaryPoster
        ? cloudinaryPoster
        : EMERGENCY_LOCAL_POSTER;

  const heroVideoUrl = resolveHeroVideoUrl(rawVideoUrl, videoQuality);
  const hasConfiguredVideo = Boolean(rawVideoUrl);
  const showHeroVideo = Boolean(
    heroVideoUrl &&
      !reduceMotion &&
      (!lowBandwidth || allowLowBandwidthVideo) &&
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
    if (isVideoPaused) {
      try {
        video.pause?.();
      } catch {
        // Ignore unimplemented media pause in test environments
      }
      return;
    }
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
  }, [showHeroVideo, isPosterSettled, isVideoPaused, heroVideoUrl]);

  const handleTogglePause = () => {
    const next = !isVideoPaused;
    setIsVideoPaused(next);
    const video = videoRef.current;
    if (!video) return;
    try {
      if (next) {
        video.pause?.();
      } else {
        const playResult = video.play?.();
        if (playResult && typeof playResult.catch === 'function') {
          void playResult.catch(() => {
            // Ignore blocked playback
          });
        }
      }
    } catch {
      // Ignore unimplemented media methods in jsdom
    }
  };

  const handleQualitySelect = (nextQuality: HeroVideoQuality) => {
    if (nextQuality !== videoQuality) {
      resumeTimeRef.current = videoRef.current?.currentTime ?? 0;
      setVideoQuality(nextQuality);
    }
    setAllowLowBandwidthVideo(true);
    setFailedVideoUrl(null);
    try {
      window.localStorage.setItem(HERO_VIDEO_QUALITY_STORAGE_KEY, nextQuality);
    } catch {
      // Ignore storage write errors
    }
  };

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
          onLoad={() => setPosterSettledUrl(resolvedPosterUrl)}
          onError={() => {
            setPosterErrorStage((prev) => {
              const prevStage = prev.src === primaryPoster ? prev.stage : 0;
              return prevStage < 2 ? { src: primaryPoster, stage: prevStage + 1 } : prev;
            });
            setPosterSettledUrl(resolvedPosterUrl);
          }}
          className="h-full w-full object-cover opacity-100 saturate-[1.06] contrast-[1.04]"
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
            onLoadedMetadata={(e) => {
              if (resumeTimeRef.current > 0 && e.currentTarget.duration > resumeTimeRef.current) {
                e.currentTarget.currentTime = resumeTimeRef.current;
              }
              resumeTimeRef.current = 0;
            }}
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

          {hasConfiguredVideo && !reduceMotion && (
            <div className="flex flex-wrap items-center gap-2 self-start lg:self-end">
              {showHeroVideo && (
                <button
                  type="button"
                  onClick={handleTogglePause}
                  aria-pressed={isVideoPaused}
                  aria-label={isVideoPaused ? 'Play background video' : 'Pause background video'}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-white/15 bg-[#071322]/75 px-3 font-mono text-[11px] font-medium text-[#F4F0E8] backdrop-blur-md transition-colors duration-150 hover:border-[#B98256] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
                >
                  {isVideoPaused ? (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{isVideoPaused ? 'Play' : 'Pause'}</span>
                </button>
              )}
              <div
                role="group"
                aria-label="Hero video quality"
                className="inline-flex w-fit items-center gap-1 rounded-md border border-white/15 bg-[#071322]/75 p-1 backdrop-blur-md"
              >
                <span className="px-2 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#F4F0E8]/60">
                  Quality
                </span>
                {HERO_VIDEO_QUALITIES.map((tier) => {
                  const isActive = videoQuality === tier.id && (!lowBandwidth || allowLowBandwidthVideo);
                  const isBuffering = isActive && showHeroVideo && !isVideoReady && !isVideoPaused;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      title={tier.hint}
                      aria-pressed={isActive}
                      onClick={() => handleQualitySelect(tier.id)}
                      className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded px-2.5 font-mono text-[11px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                        isActive
                          ? 'bg-[#B98256] font-semibold text-[#142438]'
                          : 'text-[#F4F0E8]/75 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {isBuffering && (
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-[#142438] motion-safe:animate-ping"
                          aria-hidden="true"
                        />
                      )}
                      <span>{tier.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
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
