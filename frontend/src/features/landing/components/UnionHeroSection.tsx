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

export function UnionHeroSection() {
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
        // Autoplay may be blocked by browser policy; poster fallback stays visible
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
      className="relative flex min-h-[820px] items-end overflow-hidden bg-[#142438] text-white lg:min-h-screen"
    >
      {/* Campus Hero Background Poster Image + Progressive Video Layer */}
      <motion.div
        style={reduceMotion ? undefined : { y: bgY, scale: bgScale }}
        initial={reduceMotion ? false : { opacity: 1, scale: 1.05 }}
        animate={{ opacity: 1, scale: 1.02 }}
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
          className="h-full w-full object-cover"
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
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
              isVideoReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
      </motion.div>

      {/* Light bottom/left edge fade & text-shadow keep white copy readable while keeping video/image crystal clear */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/20"
      />

      <motion.div
        style={reduceMotion ? undefined : { y: copyY, opacity: copyOpacity }}
        className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-32 pb-16 md:px-12 md:pb-24 will-change-transform"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          animate="visible"
          variants={staggerContainer}
          className="flex max-w-3xl flex-col gap-6 drop-shadow-[0_2px_14px_rgba(0,0,0,0.65)]"
        >
          <motion.span
            variants={fadeUp}
            className="text-[12px] leading-4 font-semibold uppercase tracking-[0.14em] text-[#FFEDE3]"
          >
            {block.eyebrow}
          </motion.span>

          <motion.h1
            id="hero-heading"
            variants={fadeUp}
            className="font-display text-balance text-[38px] leading-[1.12] font-medium tracking-[-0.02em] text-white sm:text-[52px] md:text-[64px] md:leading-[70px] md:tracking-[-1px]"
          >
            {block.headline}
          </motion.h1>

          <motion.p
            variants={fadeUp}
            className="max-w-xl text-pretty text-[18px] leading-[28px] text-[#F4F0E8]"
          >
            {block.subheadline}
          </motion.p>

          <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-4 pt-2">
            <a
              href={block.ctaHref}
              className="pressable inline-flex items-center justify-center rounded-[2px] bg-[#B98256] px-8 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#83542C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
            >
              {block.ctaLabel}
            </a>
            <a
              href={block.secondaryCtaHref}
              className="pressable inline-flex items-center justify-center rounded-[2px] border border-[#F4F0E8] px-8 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-white transition-colors duration-150 hover:bg-white hover:text-[#142438] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F0E8]"
            >
              {block.secondaryCtaLabel}
            </a>
          </motion.div>
        </motion.div>

        {/* Subtle Scroll Indicator */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(8px)' }}
          animate={{ opacity: 1, transform: 'translateY(0px)' }}
          transition={{ duration: 0.6, delay: 0.28, ease: EASE_OUT }}
          className="mt-12 flex items-center gap-2 text-[#F4F0E8]/80"
        >
          <span className="h-px w-8 bg-[#B98256]" aria-hidden="true" />
          <a
            href="#about"
            className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] transition-colors duration-150 hover:text-[#B98256]"
          >
            Scroll to explore
          </a>
        </motion.div>
      </motion.div>
    </section>
  );
}
