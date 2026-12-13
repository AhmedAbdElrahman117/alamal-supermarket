"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Minus, Plus, ShoppingCart, Trash2, Truck } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  FREE_DELIVERY_THRESHOLD_EGP,
  formatEgp,
  formatInteger,
  interpolate,
} from "@/lib/i18n/formatters";
import { useAuth, useCart, useLocale } from "@/providers/AppProviders";
import {
  MOTION_EASE,
  SPRING_SNAPPY,
  TransitionLink,
  startSafeViewTransition,
} from "@/components/motion/MotionPrimitives";

export default function CartPage() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const { isAuthenticated, isProfileComplete } = useAuth();
  const {
    items,
    totalCount,
    subtotalEgp,
    discountEgp,
    deliveryFeeEgp,
    totalEgp,
    setQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);

  const pendingRemoveItem = items.find((i) => i.productId === pendingRemoveId) ?? null;
  const discountedSubtotal = subtotalEgp - discountEgp;
  const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD_EGP - discountedSubtotal);

  function handleProceedToCheckout() {
    if (!isAuthenticated) {
      startSafeViewTransition(() =>
        router.push(`/auth/login?next=${encodeURIComponent("/checkout")}`)
      );
      return;
    }
    if (!isProfileComplete) {
      startSafeViewTransition(() =>
        router.push(`/auth/complete-profile?next=${encodeURIComponent("/checkout")}`)
      );
      return;
    }
    startSafeViewTransition(() => router.push("/checkout"));
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">{t.cartTitle}</h1>
          <p className="mt-1 text-sm text-muted">{t.cartSubtitle}</p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={() => setClearDialogOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-danger/35 bg-danger-tint/40 px-3.5 py-2 text-xs font-semibold text-danger transition hover:bg-danger-tint"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>{t.clearCart}</span>
          </button>
        )}
      </header>

      {items.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart className="h-7 w-7" />}
          title={t.cartEmptyTitle}
          description={t.cartEmptySubtitle}
          actionHref="/category/all"
          actionLabel={t.startShopping}
        />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Items List */}
          <section aria-label="Cart items" className="space-y-3.5 lg:col-span-8">
            <AnimatePresence initial={false}>
              {items.map((item) => {
                const name = locale === "ar" ? item.nameAr : item.nameEn;
                const hasSale =
                  typeof item.salePriceEgp === "number" && item.salePriceEgp < item.priceEgp;
                const effectiveUnit =
                  hasSale && item.salePriceEgp ? item.salePriceEgp : item.priceEgp;
                const lineTotal = Math.round(effectiveUnit * item.quantity * 100) / 100;

                return (
                  <motion.article
                    key={item.productId}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -24, scale: 0.96 }}
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.24, ease: MOTION_EASE }}
                    className="glow-card flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
                  >
                    <TransitionLink
                      href={`/product/${item.slug}`}
                      style={{ viewTransitionName: `product-image-${item.slug}` }}
                      className="relative h-24 w-full shrink-0 overflow-hidden rounded-xl bg-surface-raised sm:w-28"
                    >
                      <Image
                        src={item.imageUrl}
                        alt={name}
                        fill
                        sizes="120px"
                        className="object-cover transition duration-300 hover:scale-105"
                      />
                    </TransitionLink>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-brand-strong">{item.brand}</span>
                        <span className="ltr-isolate font-mono text-subtle">{item.unitLabel}</span>
                      </div>
                      <TransitionLink href={`/product/${item.slug}`}>
                        <h2 className="font-display text-base font-bold text-ink transition hover:text-brand">
                          {name}
                        </h2>
                      </TransitionLink>
                      <div className="ltr-isolate flex items-baseline gap-2 font-mono text-xs">
                        {hasSale && (
                          <span className="text-subtle line-through">
                            {formatEgp(item.priceEgp, locale)}
                          </span>
                        )}
                        <span className="font-semibold text-muted">
                          {formatEgp(effectiveUnit, locale)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <span className="ltr-isolate font-mono text-base font-bold text-brand-strong">
                        {formatEgp(lineTotal, locale)}
                      </span>

                      <div className="flex items-center gap-2">
                        <div className="inline-flex h-9 items-center gap-2 rounded-full bg-stepper-bg px-2 text-stepper-fg">
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.85 }}
                            onClick={() =>
                              item.quantity === 1
                                ? setPendingRemoveId(item.productId)
                                : setQuantity(item.productId, item.quantity - 1)
                            }
                            aria-label="Decrease quantity"
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full hover:bg-white/15"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </motion.button>
                          <motion.span
                            key={item.quantity}
                            initial={{ scale: 0.75 }}
                            animate={{ scale: 1 }}
                            transition={SPRING_SNAPPY}
                            className="ltr-isolate min-w-5 text-center font-mono text-xs font-bold"
                          >
                            {formatInteger(item.quantity)}
                          </motion.span>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.85 }}
                            onClick={() => setQuantity(item.productId, item.quantity + 1)}
                            disabled={item.quantity >= item.stockQuantity}
                            aria-label="Increase quantity"
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full hover:bg-white/15 disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </motion.button>
                        </div>

                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.08 }}
                          whileTap={{ scale: 0.9 }}
                          transition={SPRING_SNAPPY}
                          onClick={() => setPendingRemoveId(item.productId)}
                          aria-label={`Remove ${name}`}
                          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-outline bg-surface-raised text-muted transition hover:border-danger hover:text-danger"
                        >
                          <Trash2 className="h-4 w-4" />
                        </motion.button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </section>

          {/* Summary Sidebar */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 space-y-5 rounded-2xl border border-outline bg-surface p-6">
              <h2 className="font-display text-lg font-bold text-ink">{t.orderSummaryTitle}</h2>

              {/* Free Delivery Indicator */}
              <div
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                  remainingForFreeDelivery === 0
                    ? "bg-success-tint text-success"
                    : "bg-brand-tint text-brand-strong"
                }`}
              >
                <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {remainingForFreeDelivery === 0
                    ? t.freeDeliveryUnlocked
                    : interpolate(t.freeDeliveryHint, {
                        amount: formatEgp(remainingForFreeDelivery, locale),
                      })}
                </span>
              </div>

              <dl className="space-y-3 border-y border-outline py-4 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-muted">{t.subtotal}</dt>
                  <dd className="ltr-isolate font-mono font-semibold text-ink">
                    {formatEgp(subtotalEgp, locale)}
                  </dd>
                </div>
                {discountEgp > 0 && (
                  <div className="flex items-center justify-between">
                    <dt className="text-success">{t.discountSavings}</dt>
                    <dd className="ltr-isolate font-mono font-semibold text-success">
                      -{formatEgp(discountEgp, locale)}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <dt className="text-muted">{t.deliveryFee}</dt>
                  <dd className="ltr-isolate font-mono font-semibold text-ink">
                    {deliveryFeeEgp === 0 ? t.freeDelivery : formatEgp(deliveryFeeEgp, locale)}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-t border-outline pt-3 text-base font-bold">
                  <dt className="text-ink">{t.grandTotal}</dt>
                  <dd className="ltr-isolate font-mono text-lg text-brand-strong">
                    {formatEgp(totalEgp, locale)}
                  </dd>
                </div>
              </dl>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.97 }}
                transition={SPRING_SNAPPY}
                onClick={handleProceedToCheckout}
                className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:brightness-105"
              >
                <span>{isAuthenticated ? t.proceedToCheckout : t.loginToCheckout}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </motion.button>
            </div>
          </aside>
        </div>
      )}

      <ConfirmDialog
        open={clearDialogOpen}
        title={t.clearCartConfirmTitle}
        description={interpolate(t.clearCartConfirmBody, { count: totalCount })}
        confirmLabel={t.confirm}
        cancelLabel={t.cancel}
        onConfirm={() => {
          clearCart();
          setClearDialogOpen(false);
        }}
        onCancel={() => setClearDialogOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(pendingRemoveItem)}
        title={t.removeItemConfirmTitle}
        description={interpolate(t.removeItemConfirmBody, {
          name: pendingRemoveItem
            ? locale === "ar"
              ? pendingRemoveItem.nameAr
              : pendingRemoveItem.nameEn
            : "",
        })}
        confirmLabel={t.confirm}
        cancelLabel={t.cancel}
        onConfirm={() => {
          if (pendingRemoveItem) removeItem(pendingRemoveItem.productId);
          setPendingRemoveId(null);
        }}
        onCancel={() => setPendingRemoveId(null)}
      />
    </div>
  );
}
