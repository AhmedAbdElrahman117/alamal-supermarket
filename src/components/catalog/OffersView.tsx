"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { ArrowRight, Percent, Tag } from "lucide-react";
import type { OfferWithLinks, ProductRow } from "@/lib/catalog/types";
import { ProductCard } from "./ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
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

interface OffersViewProps {
  offers: OfferWithLinks[];
  discountedProducts: ProductRow[];
}

export function OffersView({
  offers: initialOffers,
  discountedProducts: initialDiscountedProducts,
}: OffersViewProps) {
  const { locale, t } = useLocale();
  const { filterLiveOffers, applyLiveProduct } = useLiveDiscounts();

  const offers = filterLiveOffers(initialOffers);
  const discountedProducts = initialDiscountedProducts
    .map((p) => applyLiveProduct(p))
    .filter((p) => typeof p.sale_price_egp === "number" && p.sale_price_egp < p.price_egp);

  useEffect(() => {
    setCache("offers:active", offers);
  }, [offers]);

  return (
    <div className="space-y-12">
      <header>
        <h1 className="font-display text-3xl font-bold text-ink">{t.offersPageTitle}</h1>
        <p className="mt-1.5 text-sm text-muted">{t.offersPageSubtitle}</p>
      </header>

      {offers.length === 0 ? (
        <EmptyState
          icon={<Tag className="h-7 w-7" />}
          title={t.noOffersTitle}
          description={t.noOffersSubtitle}
          actionHref="/category/all"
          actionLabel={t.heroPrimaryCta}
        />
      ) : (
        <MotionStaggerGrid className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {offers.map((offer) => {
            const href = offer.product
              ? `/product/${offer.product.slug}`
              : offer.category
                ? `/category/${offer.category.slug}`
                : "/category/all";
            const badge = offer.discount_percent
              ? `-${offer.discount_percent}% OFF`
              : offer.discount_amount
                ? `-${formatEgp(offer.discount_amount, locale)}`
                : "";
            return (
              <MotionStaggerItem key={offer.id} hoverLift>
                <article className="glow-card group flex h-full flex-col overflow-hidden rounded-2xl">
                  {offer.banner_url && (
                    <div className="relative aspect-16/7 w-full overflow-hidden bg-surface-raised">
                      <Image
                        src={offer.banner_url}
                        alt={locale === "ar" ? offer.title_ar : offer.title_en}
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover transition duration-300 group-hover:scale-105"
                      />
                      {badge && (
                        <span className="discount-ribbon" dir="ltr">
                          {badge}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div className="space-y-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-danger-tint px-3 py-1 font-mono text-xs font-bold text-danger">
                        <Percent className="h-3.5 w-3.5" />
                        <span dir="ltr">{badge}</span>
                      </span>
                      <h2 className="line-clamp-1 font-display text-xl font-bold text-ink">
                        {locale === "ar" ? offer.title_ar : offer.title_en}
                      </h2>
                      <p className="line-clamp-2 text-sm text-muted">
                        {locale === "ar" ? offer.description_ar : offer.description_en}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-outline pt-4">
                      <span className="text-xs font-semibold text-subtle">
                        {interpolate(t.endsIn, { date: formatShortDate(offer.ends_at, locale) })}
                      </span>
                      <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} transition={SPRING_SNAPPY}>
                        <TransitionLink
                          href={href}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white transition hover:brightness-105"
                        >
                          <span>{t.shopOffer}</span>
                          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                        </TransitionLink>
                      </motion.div>
                    </div>
                  </div>
                </article>
              </MotionStaggerItem>
            );
          })}
        </MotionStaggerGrid>
      )}

      {discountedProducts.length > 0 && (
        <MotionSection className="space-y-5">
          <h2 className="font-display text-2xl font-bold text-ink">{t.featuredOffersTitle}</h2>
          <MotionStaggerGrid className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {discountedProducts.map((product) => (
              <MotionStaggerItem key={product.id}>
                <ProductCard product={product} layout="grid" />
              </MotionStaggerItem>
            ))}
          </MotionStaggerGrid>
        </MotionSection>
      )}
    </div>
  );
}
