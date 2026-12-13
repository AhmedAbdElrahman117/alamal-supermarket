"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { ArrowRight, Percent, Sparkles, Tag, Truck } from "lucide-react";
import type { BannerRow, CategoryRow, OfferWithLinks, ProductRow } from "@/lib/catalog/types";
import { HomeBannerCarousel } from "./HomeBannerCarousel";
import { ProductCard } from "./ProductCard";
import { setCache } from "@/lib/cache/local-cache";
import { formatEgp, formatShortDate, interpolate } from "@/lib/i18n/formatters";
import { useLocale } from "@/providers/AppProviders";
import { useLiveDiscounts } from "@/providers/LiveDiscountsProvider";
import {
  MotionSection,
  MotionStaggerGrid,
  MotionStaggerItem,
  SPRING_SNAPPY,
  TransitionLink,
} from "@/components/motion/MotionPrimitives";

interface HomeViewProps {
  banners: BannerRow[];
  categories: CategoryRow[];
  offers: OfferWithLinks[];
  featuredProducts: ProductRow[];
  totalProductsCount: number;
}

export function HomeView({
  banners,
  categories,
  offers: initialOffers,
  featuredProducts,
  totalProductsCount,
}: HomeViewProps) {
  const { locale, t } = useLocale();
  const { filterLiveOffers } = useLiveDiscounts();
  const offers = filterLiveOffers(initialOffers);

  // Populate 30-minute localStorage catalog cache on mount
  useEffect(() => {
    if (categories.length > 0) setCache("categories:all", categories);
    if (offers.length > 0) setCache("offers:active", offers);
    if (featuredProducts.length > 0) setCache("products:featured", featuredProducts);
  }, [categories, offers, featuredProducts]);

  return (
    <div className="space-y-14">
      {/* RestoQR-style Picture-Only Banner Carousel */}
      {banners.length > 0 && <HomeBannerCarousel banners={banners} />}

      {/* Hero Banner */}
      <section className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-outline bg-surface p-6 sm:p-10 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-tint px-3.5 py-1.5 text-xs font-semibold text-brand-strong">
            <Truck className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            <span>{t.heroBadge}</span>
          </span>

          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl sm:leading-tight">
            {t.heroTitle}
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            {t.heroSubtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <motion.div whileHover={{ scale: 1.03, y: -1 }} whileTap={{ scale: 0.97 }} transition={SPRING_SNAPPY}>
              <TransitionLink
                href="/category/all"
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-105"
              >
                <span>{t.heroPrimaryCta}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </TransitionLink>
            </motion.div>
            <motion.div whileHover={{ scale: 1.03, y: -1 }} whileTap={{ scale: 0.97 }} transition={SPRING_SNAPPY}>
              <TransitionLink
                href="/offers"
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-outline bg-surface-raised px-5 py-3 text-sm font-semibold text-ink transition hover:border-brand hover:text-brand"
              >
                <Tag className="h-4 w-4 text-brand" aria-hidden="true" />
                <span>{t.heroSecondaryCta}</span>
              </TransitionLink>
            </motion.div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-3 pt-4">
            <div className="glow-card rounded-2xl p-3.5">
              <p className="ltr-isolate font-mono text-xl font-bold text-brand-strong sm:text-2xl">
                {totalProductsCount}+
              </p>
              <p className="mt-0.5 text-xs font-medium text-muted">{t.statProductsLabel}</p>
            </div>
            <div className="glow-card rounded-2xl p-3.5">
              <p className="ltr-isolate font-mono text-xl font-bold text-brand-strong sm:text-2xl">
                {categories.length}
              </p>
              <p className="mt-0.5 text-xs font-medium text-muted">{t.statAislesLabel}</p>
            </div>
            <div className="glow-card rounded-2xl p-3.5">
              <p className="ltr-isolate font-mono text-xl font-bold text-brand-strong sm:text-2xl">
                {t.statFreeDeliveryValue}
              </p>
              <p className="mt-0.5 text-xs font-medium text-muted">{t.statFreeDeliveryLabel}</p>
            </div>
          </div>
        </div>

        <div className="relative aspect-4/3 overflow-hidden rounded-2xl border border-outline bg-surface-raised lg:col-span-5">
          <Image
            src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80"
            alt={t.brandName}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 42vw"
            className="object-cover"
          />
        </div>
      </section>

      {/* Shop by Aisle (6 Categories) */}
      <MotionSection aria-labelledby="aisles-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="aisles-heading" className="font-display text-2xl font-bold text-ink sm:text-3xl">
              {t.shopByAisleTitle}
            </h2>
            <p className="mt-1 text-sm text-muted">{t.shopByAisleSubtitle}</p>
          </div>
          <TransitionLink
            href="/category/all"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-strong hover:underline"
          >
            <span>{t.viewAll}</span>
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </TransitionLink>
        </div>

        <MotionStaggerGrid className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {categories.map((cat) => (
            <MotionStaggerItem key={cat.id} hoverLift>
              <TransitionLink
                href={`/category/${cat.slug}`}
                className="glow-card group flex h-full flex-col overflow-hidden rounded-2xl p-2.5"
              >
                <div className="relative aspect-4/3 w-full overflow-hidden rounded-xl bg-surface-raised">
                  {cat.image_url && (
                    <Image
                      src={cat.image_url}
                      alt={locale === "ar" ? cat.name_ar : cat.name_en}
                      fill
                      sizes="(max-width: 640px) 50vw, 180px"
                      className="object-cover transition duration-300 group-hover:scale-105"
                    />
                  )}
                </div>
                <div className="p-2 pt-2.5">
                  <h3 className="line-clamp-1 font-display text-sm font-bold text-ink group-hover:text-brand">
                    {locale === "ar" ? cat.name_ar : cat.name_en}
                  </h3>
                  <p className="mt-1 text-xs text-subtle">
                    {interpolate(t.itemsCountLabel, { count: cat.products_count })}
                  </p>
                </div>
              </TransitionLink>
            </MotionStaggerItem>
          ))}
        </MotionStaggerGrid>
      </MotionSection>

      {/* Active Offers Strip */}
      {offers.length > 0 && (
        <MotionSection aria-labelledby="offers-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="offers-heading" className="font-display text-2xl font-bold text-ink sm:text-3xl">
                {t.featuredOffersTitle}
              </h2>
              <p className="mt-1 text-sm text-muted">{t.featuredOffersSubtitle}</p>
            </div>
            <TransitionLink
              href="/offers"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-strong hover:underline"
            >
              <span>{t.viewAll}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </TransitionLink>
          </div>

          <MotionStaggerGrid className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {offers.slice(0, 4).map((offer) => {
              const href = offer.product
                ? `/product/${offer.product.slug}`
                : offer.category
                  ? `/category/${offer.category.slug}`
                  : "/offers";
              const badgeLabel = offer.discount_percent
                ? `-${offer.discount_percent}% OFF`
                : offer.discount_amount
                  ? `-${formatEgp(offer.discount_amount, locale)}`
                  : "";

              return (
                <MotionStaggerItem key={offer.id} hoverLift>
                  <TransitionLink
                    href={href}
                    className="glow-card group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-5 sm:flex-row sm:items-center sm:gap-5"
                  >
                    <div className="relative z-10 flex-1 space-y-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-danger-tint px-3 py-1 font-mono text-xs font-bold text-danger">
                        <Percent className="h-3.5 w-3.5" aria-hidden="true" />
                        <span dir="ltr">{badgeLabel}</span>
                      </span>
                      <h3 className="line-clamp-1 font-display text-lg font-bold text-ink group-hover:text-brand">
                        {locale === "ar" ? offer.title_ar : offer.title_en}
                      </h3>
                      <p className="line-clamp-2 text-xs leading-relaxed text-muted">
                        {locale === "ar" ? offer.description_ar : offer.description_en}
                      </p>
                      <p className="text-xs font-semibold text-subtle">
                        {interpolate(t.endsIn, { date: formatShortDate(offer.ends_at, locale) })}
                      </p>
                    </div>
                    {offer.banner_url && (
                      <div className="relative mt-4 h-28 w-full shrink-0 overflow-hidden rounded-xl bg-surface-raised sm:mt-0 sm:h-28 sm:w-40">
                        <Image
                          src={offer.banner_url}
                          alt={locale === "ar" ? offer.title_ar : offer.title_en}
                          fill
                          sizes="180px"
                          className="object-cover transition duration-300 group-hover:scale-105"
                        />
                      </div>
                    )}
                  </TransitionLink>
                </MotionStaggerItem>
              );
            })}
          </MotionStaggerGrid>
        </MotionSection>
      )}

      {/* Popular Egyptian Products */}
      <MotionSection aria-labelledby="popular-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint text-brand">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="popular-heading" className="font-display text-2xl font-bold text-ink sm:text-3xl">
                {t.popularProductsTitle}
              </h2>
              <p className="text-sm text-muted">{t.popularProductsSubtitle}</p>
            </div>
          </div>
          <TransitionLink
            href="/category/all"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-strong hover:underline"
          >
            <span>{t.viewAll}</span>
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </TransitionLink>
        </div>

        <MotionStaggerGrid className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredProducts.map((product) => (
            <MotionStaggerItem key={product.id}>
              <ProductCard product={product} layout="grid" />
            </MotionStaggerItem>
          ))}
        </MotionStaggerGrid>
      </MotionSection>
    </div>
  );
}
