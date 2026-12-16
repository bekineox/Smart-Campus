'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { HighlightPhotoItem, PAST_PHOTO_HIGHLIGHTS } from '../activities-data';
import { fadeUp, staggerContainer } from '../union-data';
import { useUnionBlock } from '../useUnionContent';

const DEFAULT_PAST_GALLERY = {
  eyebrow: 'Featured Memory',
  headline: 'Semester Opening Assembly & Community Fair',
  subheadline:
    'Welcoming incoming cohorts to Arba Minch University with student-led campus tours, club introductions, and an evening cultural program.',
  body: 'The next memory could be yours.',
  ctaLabel: 'Discover Upcoming Activities',
  ctaHref: '/activities',
  imageUrl: '/images/union/activities-hero.jpg',
  imageAlt: 'Students gathering at the Semester Opening Assembly and Community Fair',
  meta: {
    calloutTitle: 'Through the lens of campus life.',
    tag: 'Photo Highlights',
    items: PAST_PHOTO_HIGHLIGHTS.map((p) => ({
      id: p.id,
      title: p.caption,
      imageUrl: p.src,
      imageAlt: p.alt,
    })),
  },
};

export function PastHighlightsGalleryAndCta() {
  const reduceMotion = useReducedMotion();
  const galleryBlock = useUnionBlock('activities-past', 'gallery', DEFAULT_PAST_GALLERY);
  const [activePhotoIndex, setActivePhotoIndex] = useState<number | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const galleryPhotos: HighlightPhotoItem[] = (
    galleryBlock.meta?.items ?? DEFAULT_PAST_GALLERY.meta.items
  ).map((item, idx) => {
    const def = PAST_PHOTO_HIGHLIGHTS[idx % PAST_PHOTO_HIGHLIGHTS.length];
    return {
      id: item.id || def.id,
      src: item.imageUrl || def.src,
      alt: item.imageAlt || def.alt,
      caption: item.title || def.caption,
      spanClass: def.spanClass,
      aspectClass: def.aspectClass,
    };
  });

  const activePhoto: HighlightPhotoItem | null =
    activePhotoIndex !== null ? galleryPhotos[activePhotoIndex] ?? null : null;

  useEffect(() => {
    if (activePhotoIndex === null) return;
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActivePhotoIndex(null);
      } else if (e.key === 'ArrowRight') {
        setActivePhotoIndex((prev) =>
          prev === null ? null : (prev + 1) % galleryPhotos.length
        );
      } else if (e.key === 'ArrowLeft') {
        setActivePhotoIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + galleryPhotos.length) % galleryPhotos.length
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePhotoIndex, galleryPhotos.length]);

  return (
    <>
      {/* SECTION C — PHOTO HIGHLIGHTS GALLERY (PURE WHITE) */}
      <section
        aria-labelledby="photo-highlights-heading"
        className="bg-white py-16 text-[#142438] md:py-24"
      >
        <div className="mx-auto max-w-7xl px-6 md:px-12">
          <div className="mb-12 flex max-w-2xl flex-col gap-1.5">
            <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#364B41]">
              {galleryBlock.meta?.tag || 'Photo Highlights'}
            </span>
            <h2
              id="photo-highlights-heading"
              className="font-display text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-[#142438] md:text-[40px] md:leading-[46px]"
            >
              {galleryBlock.meta?.calloutTitle || 'Through the lens of campus life.'}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
            {galleryPhotos.map((photo, index) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setActivePhotoIndex(index)}
                className={`group overflow-hidden rounded-[2px] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${photo.spanClass}`}
              >
                <div className="overflow-hidden rounded-[2px] border border-[#E6E2DA]">
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    className={`w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:group-hover:scale-105 ${photo.aspectClass}`}
                  />
                </div>
                <p className="mt-2 text-[14px] leading-[22px] text-[#667085] group-hover:text-[#142438]">
                  {photo.caption}
                </p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION D — FEATURED MEMORY (WARM IVORY) */}
      <section className="bg-[#F4F0E8] py-16 text-[#142438] md:py-24">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-6 md:px-12 lg:grid-cols-12">
          <div className="overflow-hidden rounded-[2px] border border-[#E6E2DA] lg:col-span-7">
            <img
              src={galleryBlock.imageUrl}
              alt={galleryBlock.imageAlt}
              className="aspect-[16/9] w-full object-cover"
            />
          </div>
          <div className="flex flex-col gap-4 lg:col-span-5">
            <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#83542C]">
              {galleryBlock.eyebrow}
            </span>
            <h2 className="font-display text-[24px] leading-[30px] font-medium text-[#142438] md:text-[32px] md:leading-[38px]">
              {galleryBlock.headline}
            </h2>
            <p className="text-[16px] leading-[26px] text-[#223146]">
              {galleryBlock.subheadline}
            </p>
          </div>
        </div>
      </section>

      {/* SECTION E — FINAL CTA (MIDNIGHT INK) */}
      <section className="border-t border-[#38485D] bg-[#142438] py-20 text-center text-white md:py-28">
        <motion.div
          variants={staggerContainer}
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.25 }}
          className="mx-auto flex max-w-4xl flex-col items-center gap-6 px-6 md:px-12"
        >
          <motion.span variants={fadeUp} className="h-px w-12 bg-[#B98256]" aria-hidden="true" />
          <motion.h2
            variants={fadeUp}
            className="font-display text-balance text-[30px] leading-[1.14] font-medium tracking-[-0.02em] text-white md:text-[48px] md:leading-[54px]"
          >
            {galleryBlock.body}
          </motion.h2>
          <motion.div variants={fadeUp}>
            <Link
              href={galleryBlock.ctaHref}
              className="pressable inline-flex items-center justify-center rounded-[2px] bg-[#B98256] px-10 py-4 text-[14px] font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#83542C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
            >
              {galleryBlock.ctaLabel}
            </Link>
          </motion.div>
        </motion.div>
      </section>

      {/* LIGHTBOX MODAL */}
      {activePhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo highlight viewer"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1C30]/85 p-4 backdrop-blur-xs"
          onClick={() => setActivePhotoIndex(null)}
        >
          <div
            className="relative w-full max-w-3xl rounded-[2px] border border-[#38485D] bg-[#142438] p-4 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[12px] font-semibold uppercase tracking-[1px] text-[#B98256]">
                Photo {(activePhotoIndex ?? 0) + 1} of {galleryPhotos.length}
              </span>
              <button
                ref={closeButtonRef}
                type="button"
                aria-label="Close image viewer"
                onClick={() => setActivePhotoIndex(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] text-[#F4F0E8] hover:bg-white/10 hover:text-[#B98256] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <img
              src={activePhoto.src}
              alt={activePhoto.alt}
              className="max-h-[70vh] w-full rounded-[2px] object-contain"
            />

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <p className="text-[14px] leading-[22px] text-[#F4F0E8]">{activePhoto.caption}</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={() =>
                    setActivePhotoIndex((prev) =>
                      prev === null
                        ? 0
                        : (prev - 1 + galleryPhotos.length) %
                          galleryPhotos.length
                    )
                  }
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#38485D] text-[#F4F0E8] hover:border-[#B98256] hover:text-[#B98256] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={() =>
                    setActivePhotoIndex((prev) =>
                      prev === null ? 0 : (prev + 1) % galleryPhotos.length
                    )
                  }
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#38485D] text-[#F4F0E8] hover:border-[#B98256] hover:text-[#B98256] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
