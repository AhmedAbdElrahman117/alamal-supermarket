"use client";

import React, { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { Clock, Heart, LogIn, RefreshCw, Star, Truck } from "lucide-react";
import type { ProductRow } from "@/lib/catalog/types";
import { ProductCard } from "./ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuth, useFavorites, useLocale } from "@/providers/AppProviders";
import { useLiveDiscounts } from "@/providers/LiveDiscountsProvider";
import {
  MotionStaggerGrid,
  MotionStaggerItem,
  SPRING_SNAPPY,
  TransitionLink,
} from "@/components/motion/MotionPrimitives";

interface FavoritesViewProps {
  initialProducts: ProductRow[];
  initialAuthenticated: boolean;
}

export function FavoritesView({ initialProducts, initialAuthenticated }: FavoritesViewProps) {
  const { t } = useLocale();
  const { isAuthenticated, isLoading, openAuthPrompt } = useAuth();
  const { favoriteIds } = useFavorites();
  const { applyLiveProduct } = useLiveDiscounts();
  const promptedRef = useRef(false);

  const signedIn = isLoading ? initialAuthenticated : isAuthenticated;

  // Automatically show the Login Benefits dialog once when a guest lands on /favorites
  useEffect(() => {
    if (!isLoading && !isAuthenticated && !promptedRef.current) {
      promptedRef.current = true;
      openAuthPrompt("favorite", "/favorites");
    }
  }, [isAuthenticated, isLoading, openAuthPrompt]);

  if (!signedIn) {
    return (
      <section className="mx-auto max-w-lg rounded-2xl border border-outline bg-surface p-6 shadow-xs sm:p-8">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-tint text-heart">
          <Heart className="h-6 w-6 fill-heart text-heart" aria-hidden="true" />
        </div>

        <h1 className="font-display text-2xl font-bold text-ink">{t.authRequiredFavTitle}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t.authRequiredFavSubtitle}</p>

        <ul className="mt-5 space-y-2.5 rounded-xl border border-outline bg-surface-raised p-4 text-xs leading-relaxed text-ink">
          <li className="flex items-start gap-2.5">
            <Heart className="mt-0.5 h-4 w-4 shrink-0 text-heart" aria-hidden="true" />
            <span>{t.authBenefitFavorites}</span>
          </li>
          <li className="flex items-start gap-2.5">
            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <span>{t.authBenefitCheckout}</span>
          </li>
          <li className="flex items-start gap-2.5">
            <Star className="mt-0.5 h-4 w-4 shrink-0 text-star" aria-hidden="true" />
            <span>{t.authBenefitReviews}</span>
          </li>
          <li className="flex items-start gap-2.5">
            <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            <span>{t.authBenefitSync}</span>
          </li>
        </ul>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <motion.div className="flex-1" whileHover={{ scale: 1.02, y: -1 }} whileTap={{ scale: 0.97 }} transition={SPRING_SNAPPY}>
            <TransitionLink
              href="/auth/login?next=%2Ffavorites"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:brightness-105"
            >
              <LogIn className="h-4 w-4 text-white" aria-hidden="true" />
              <span>{t.signInBtn}</span>
            </TransitionLink>
          </motion.div>
          <motion.div className="flex-1" whileHover={{ scale: 1.02, y: -1 }} whileTap={{ scale: 0.97 }} transition={SPRING_SNAPPY}>
            <TransitionLink
              href="/category/all"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-outline bg-surface-raised px-4 py-3 text-sm font-semibold text-ink transition hover:border-brand"
            >
              <Clock className="h-4 w-4 text-muted" aria-hidden="true" />
              <span>{t.laterBtn}</span>
            </TransitionLink>
          </motion.div>
        </div>
      </section>
    );
  }

  const visibleProducts = initialProducts
    .filter((p) => favoriteIds.has(p.id))
    .map((p) => applyLiveProduct(p))
    .filter((p) => p.is_available && p.is_visible);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-bold text-ink">{t.favoritesTitle}</h1>
        <p className="mt-1 text-sm text-muted">{t.favoritesSubtitle}</p>
      </header>

      {visibleProducts.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-7 w-7" />}
          title={t.favoritesEmptyTitle}
          description={t.favoritesEmptySubtitle}
          actionHref="/category/all"
          actionLabel={t.startShopping}
        />
      ) : (
        <MotionStaggerGrid className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visibleProducts.map((product) => (
            <MotionStaggerItem key={product.id}>
              <ProductCard product={product} layout="grid" />
            </MotionStaggerItem>
          ))}
        </MotionStaggerGrid>
      )}
    </div>
  );
}
