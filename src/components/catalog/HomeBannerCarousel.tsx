"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { motion } from "motion/react";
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

/**
 * Computes shortest circular offset of `index` relative to `active` in a ring of `count`.
 * For count >= 3: returns -1 (prev), 0 (center), +1 (next), or >=2 / <=-2 (offscreen).
 */
function getCircularOffset(index: number, active: number, count: number): number {
  let diff = (index - active + count) % count;
  if (diff > count / 2) diff -= count;
  return diff;
}

export function HomeBannerCarousel({ banners }: HomeBannerCarouselProps) {
  const { locale, dir } = useLocale();
  const { nowMs } = useLiveDiscounts();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartXRef = useRef<number | null>(null);

  const activeBanners = useMemo(() => {
    return banners.filter((b) => {
      if (!b.is_active) return false;
      if (b.starts_at && new Date(b.starts_at).getTime() > nowMs) return false;
      if (b.ends_at && new Date(b.ends_at).getTime() <= nowMs) return false;
      return true;
    });
  }, [banners, nowMs]);

  const count = activeBanners.length;
  const safeIndex = count > 0 ? ((activeIndex % count) + count) % count : 0;

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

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

  function handleTouchStart(e: React.TouchEvent) {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartXRef.current === null || count <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) < 40) return;
    const swipedForward = dir === "rtl" ? delta > 0 : delta < 0;
    if (swipedForward) {
      goNext();
    } else {
      goPrev();
    }
  }

  // Single banner: clean static full-width card
  if (count === 1) {
    const only = activeBanners[0];
    const alt = locale === "ar" ? only.alt_ar : only.alt_en;
    const redirect = normalizeRedirectUrl(only.redirect_url);
    const img = (
      <div className="relative aspect-21/9 max-h-80 w-full overflow-hidden rounded-2xl border-2 border-brand/70 bg-surface-raised shadow-md">
        <Image src={only.image_url} alt={alt} fill priority sizes="100vw" className="object-cover" />
      </div>
    );
    return (
      <section aria-label={locale === "ar" ? "بانر الأمل ماركت" : "El Amal Market Banner"}>
        {redirect.type === "internal" ? (
          <TransitionLink href={redirect.href} aria-label={alt} className="block">
            {img}
          </TransitionLink>
        ) : redirect.type === "external" ? (
          <a href={redirect.href} target="_blank" rel="noopener noreferrer" aria-label={alt} className="block">
            {img}
          </a>
        ) : (
          img
        )}
      </section>
    );
  }

  const rtlSign = dir === "rtl" ? -1 : 1;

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
      {/* Whole-Card Sliding Stage */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative h-48 w-full overflow-hidden sm:h-56 md:h-64 lg:h-76"
      >
        {activeBanners.map((banner, idx) => {
          const offset = getCircularOffset(idx, safeIndex, count);
          const isCenter = offset === 0;
          const isAdjacent = Math.abs(offset) === 1;
          const alt = locale === "ar" ? banner.alt_ar : banner.alt_en;
          const redirect = normalizeRedirectUrl(banner.redirect_url);

          // Position each physical banner card relative to the center of the stage.
          // Center card sits at x: "0%" (62% width on md+, 100% on mobile).
          // Side peek cards sit at ±102% of their own width so they peek cleanly on both sides.
          const xPercent = offset * 102 * rtlSign;
          const targetScale = isCenter ? 1 : isAdjacent ? 0.88 : 0.78;
          const targetOpacity = isCenter ? 1 : isAdjacent ? 0.58 : 0;

          const cardImage = (
            <div className="relative h-full w-full overflow-hidden rounded-2xl bg-surface-raised">
              <Image
                src={banner.image_url}
                alt={alt}
                fill
                priority={isCenter}
                sizes="(max-width: 768px) 100vw, 64vw"
                className="object-cover"
              />
              {!isCenter && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-page/20 dark:bg-black/30"
                />
              )}
            </div>
          );

          return (
            <motion.div
              key={banner.id}
              initial={false}
              animate={{
                x: `${xPercent}%`,
                scale: targetScale,
                opacity: targetOpacity,
              }}
              transition={{
                duration: 0.48,
                ease: MOTION_EASE,
              }}
              style={{ zIndex: isCenter ? 20 : isAdjacent ? 10 : 0 }}
              className={`absolute inset-y-0 inset-x-0 mx-auto w-full overflow-hidden rounded-2xl md:w-[62%] ${
                isCenter
                  ? "border-2 border-brand/80 shadow-[0_14px_34px_-14px_color-mix(in_srgb,var(--brand)_48%,transparent)]"
                  : "border border-outline"
              } ${!isCenter && !isAdjacent ? "pointer-events-none" : ""}`}
            >
              {isCenter ? (
                redirect.type === "internal" ? (
                  <TransitionLink
                    href={redirect.href}
                    aria-label={alt}
                    className="block h-full w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    {cardImage}
                  </TransitionLink>
                ) : redirect.type === "external" ? (
                  <a
                    href={redirect.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={alt}
                    className="block h-full w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    {cardImage}
                  </a>
                ) : (
                  cardImage
                )
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={alt}
                  className="block h-full w-full cursor-pointer"
                >
                  {cardImage}
                </button>
              )}
            </motion.div>
          );
        })}

        {/* Left / Right Circular Navigation Arrows */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
          transition={SPRING_SNAPPY}
          onClick={goPrev}
          aria-label={locale === "ar" ? "البانر السابق" : "Previous banner"}
          className="absolute start-2 top-1/2 z-30 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-outline bg-surface/90 text-ink shadow-md backdrop-blur-xs transition hover:border-brand hover:text-brand sm:h-10 sm:w-10"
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
          className="absolute end-2 top-1/2 z-30 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-outline bg-surface/90 text-ink shadow-md backdrop-blur-xs transition hover:border-brand hover:text-brand sm:h-10 sm:w-10"
        >
          <ChevronRight className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
        </motion.button>
      </div>

      {/* Pill Pagination Indicators */}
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
    </section>
  );
}
