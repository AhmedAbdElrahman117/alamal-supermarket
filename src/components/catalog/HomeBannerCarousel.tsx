"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { BannerRow } from "@/lib/catalog/types";
import { useLocale } from "@/providers/AppProviders";
import { useLiveDiscounts } from "@/providers/LiveDiscountsProvider";
import { MOTION_EASE, SPRING_SNAPPY, TransitionLink } from "@/components/motion/MotionPrimitives";

interface HomeBannerCarouselProps {
  banners: BannerRow[];
}

function normalizeRedirectUrl(raw: string | null | undefined): {
  type: "internal" | "external" | "none";
  href: string;
} {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return { type: "none", href: "" };
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return { type: "internal", href: trimmed };
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return { type: "external", href: trimmed };
  }
  return { type: "none", href: "" };
}

export function HomeBannerCarousel({ banners }: HomeBannerCarouselProps) {
  const { locale } = useLocale();
  const { nowMs } = useLiveDiscounts();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  // Live filter active banners within their optional starts_at / ends_at window
  const activeBanners = useMemo(() => {
    return banners.filter((b) => {
      if (!b.is_active) return false;
      if (b.starts_at && new Date(b.starts_at).getTime() > nowMs) return false;
      if (b.ends_at && new Date(b.ends_at).getTime() <= nowMs) return false;
      return true;
    });
  }, [banners, nowMs]);

  const count = activeBanners.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  // Gentle auto-advance every 5.5s (pauses on hover/focus or reduced motion)
  useEffect(() => {
    if (count <= 1 || paused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, 5500);
    return () => window.clearInterval(id);
  }, [count, paused]);

  if (count === 0) return null;

  const prevIdx = (safeIndex - 1 + count) % count;
  const nextIdx = (safeIndex + 1) % count;
  const activeBanner = activeBanners[safeIndex];
  const prevBanner = activeBanners[prevIdx];
  const nextBanner = activeBanners[nextIdx];

  const activeAlt = locale === "ar" ? activeBanner.alt_ar : activeBanner.alt_en;
  const prevAlt = locale === "ar" ? prevBanner.alt_ar : prevBanner.alt_en;
  const nextAlt = locale === "ar" ? nextBanner.alt_ar : nextBanner.alt_en;
  const redirect = normalizeRedirectUrl(activeBanner.redirect_url);

  const centerVisual = (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-surface-raised">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeBanner.id}
          initial={{ opacity: 0.35, scale: 1.02 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0.35, scale: 0.99 }}
          transition={{ duration: 0.32, ease: MOTION_EASE }}
          className="relative h-full w-full"
        >
          <Image
            src={activeBanner.image_url}
            alt={activeAlt}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 55vw"
            className={`object-cover ${
              redirect.type !== "none" ? "transition-transform duration-500 group-hover:scale-[1.03]" : ""
            }`}
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );

  return (
    <section
      aria-label={locale === "ar" ? "عروض وبانرات الأمل ماركت" : "El Amal Market Banners"}
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="space-y-3.5"
    >
      <div className="relative flex items-center gap-3 sm:gap-4">
        {/* Previous Side Peek Card (Tablet & Desktop, when 2+ banners) */}
        {count >= 2 && (
          <button
            type="button"
            onClick={goPrev}
            aria-label={locale === "ar" ? "البانر السابق" : "Previous banner"}
            className="relative hidden h-44 w-1/5 shrink-0 cursor-pointer overflow-hidden rounded-2xl border border-outline bg-surface-raised opacity-60 transition duration-300 hover:border-brand/60 hover:opacity-90 md:block lg:h-60"
          >
            <Image
              src={prevBanner.image_url}
              alt={prevAlt}
              fill
              sizes="22vw"
              className="object-cover"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-page/25 dark:bg-black/35"
            />
          </button>
        )}

        {/* Active Center Focal Picture-Only Banner */}
        <div
          className={`group relative overflow-hidden rounded-2xl border-2 border-brand/70 bg-surface shadow-[0_12px_34px_-14px_color-mix(in_srgb,var(--brand)_42%,transparent)] transition hover:border-brand ${
            count >= 2
              ? "aspect-16/9 w-full flex-1 md:aspect-auto md:h-52 lg:h-72"
              : "aspect-21/9 w-full max-h-80"
          }`}
        >
          {redirect.type === "internal" ? (
            <TransitionLink
              href={redirect.href}
              aria-label={activeAlt}
              className="block h-full w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              {centerVisual}
            </TransitionLink>
          ) : redirect.type === "external" ? (
            <a
              href={redirect.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={activeAlt}
              className="block h-full w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              {centerVisual}
            </a>
          ) : (
            centerVisual
          )}
        </div>

        {/* Next Side Peek Card (Tablet & Desktop, when 2+ banners) */}
        {count >= 2 && (
          <button
            type="button"
            onClick={goNext}
            aria-label={locale === "ar" ? "البانر التالي" : "Next banner"}
            className="relative hidden h-44 w-1/5 shrink-0 cursor-pointer overflow-hidden rounded-2xl border border-outline bg-surface-raised opacity-60 transition duration-300 hover:border-brand/60 hover:opacity-90 md:block lg:h-60"
          >
            <Image
              src={nextBanner.image_url}
              alt={nextAlt}
              fill
              sizes="22vw"
              className="object-cover"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-page/25 dark:bg-black/35"
            />
          </button>
        )}

        {/* Left / Right Circular Navigation Arrows */}
        {count >= 2 && (
          <>
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              transition={SPRING_SNAPPY}
              onClick={goPrev}
              aria-label={locale === "ar" ? "البانر السابق" : "Previous banner"}
              className="absolute start-2 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-outline bg-surface/90 text-ink shadow-md backdrop-blur-xs transition hover:border-brand hover:text-brand sm:h-10 sm:w-10"
            >
              <ChevronLeft className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              transition={SPRING_SNAPPY}
              onClick={goNext}
              aria-label={locale === "ar" ? "البانر التالي" : "Next banner"}
              className="absolute end-2 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-outline bg-surface/90 text-ink shadow-md backdrop-blur-xs transition hover:border-brand hover:text-brand sm:h-10 sm:w-10"
            >
              <ChevronRight className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
            </motion.button>
          </>
        )}
      </div>

      {/* Pill Pagination Indicators */}
      {count >= 2 && (
        <div
          className="flex items-center justify-center gap-2"
          role="tablist"
          aria-label={locale === "ar" ? "اختيار البانر" : "Choose banner slide"}
        >
          {activeBanners.map((banner, idx) => {
            const isActive = idx === safeIndex;
            return (
              <button
                key={banner.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`${locale === "ar" ? "بانر" : "Banner"} ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                  isActive
                    ? "w-7 bg-brand shadow-[0_0_10px_color-mix(in_srgb,var(--brand)_55%,transparent)]"
                    : "w-2 bg-outline hover:bg-subtle"
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
