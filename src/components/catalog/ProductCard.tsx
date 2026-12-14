"use client";

import React from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { Eye, Heart, Minus, Plus, ShoppingCart, Star, Trash2 } from "lucide-react";
import type { ProductRow } from "@/lib/catalog/types";
import { formatEgp, formatInteger, getDiscountPercent, interpolate } from "@/lib/i18n/formatters";
import { useCart, useFavorites, useLocale, useToast } from "@/providers/AppProviders";
import { useLiveDiscounts } from "@/providers/LiveDiscountsProvider";
import { SPRING_SNAPPY, TransitionLink } from "@/components/motion/MotionPrimitives";

interface ProductCardProps {
  product: ProductRow;
  layout?: "grid" | "list";
}

export function ProductCard({ product: initialProduct, layout = "grid" }: ProductCardProps) {
  const { locale, t } = useLocale();
  const { addItem, setQuantity, removeItem, getQuantity } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { pushToast } = useToast();
  const { applyLiveProduct } = useLiveDiscounts();
  const product = applyLiveProduct(initialProduct);

  const qty = getQuantity(product.id);
  const favorited = isFavorite(product.id);
  const name = locale === "ar" ? product.name_ar : product.name_en;
  const description = locale === "ar" ? product.description_ar : product.description_en;
  const hasSale =
    typeof product.sale_price_egp === "number" && product.sale_price_egp < product.price_egp;
  const effectivePrice = hasSale && product.sale_price_egp ? product.sale_price_egp : product.price_egp;
  const discountPercent = getDiscountPercent(product.price_egp, product.sale_price_egp);
  const outOfStock = product.stock_quantity <= 0;
  const lowStock = !outOfStock && product.stock_quantity <= 10;

  function handleAdd() {
    if (outOfStock) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      brand: product.brand,
      nameEn: product.name_en,
      nameAr: product.name_ar,
      unitLabel: product.unit_label,
      imageUrl: product.image_url,
      priceEgp: product.price_egp,
      salePriceEgp: product.sale_price_egp,
      stockQuantity: product.stock_quantity,
    });
    pushToast(t.addedToCart, "success");
  }

  if (layout === "list") {
    return (
      <motion.article
        layout
        whileHover={{ y: -3 }}
        transition={SPRING_SNAPPY}
        className="glow-card flex flex-col gap-4 rounded-2xl p-3.5 sm:flex-row sm:items-center"
      >
        <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl bg-surface-raised sm:w-36">
          <TransitionLink href={`/product/${product.slug}`} className="block h-full w-full">
            <Image
              src={product.image_url}
              alt={name}
              fill
              sizes="160px"
              className="object-cover transition duration-300 hover:scale-105"
            />
          </TransitionLink>
          {discountPercent && (
            <span className="discount-ribbon is-compact" dir="ltr">
              -{discountPercent}%
            </span>
          )}
          <motion.button
            type="button"
            whileHover={{ scale: 1.12 }}
            whileTap={{ scale: 0.82 }}
            transition={SPRING_SNAPPY}
            onClick={() => void toggleFavorite(product.id)}
            aria-pressed={favorited}
            aria-label={favorited ? t.removeFavoriteAria : t.addFavoriteAria}
            className="absolute inset-e-2 top-2 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-surface/90 shadow-sm backdrop-blur-xs"
          >
            <Heart
              className={`h-4 w-4 transition-colors ${favorited ? "fill-heart text-heart" : "text-muted"}`}
              aria-hidden="true"
            />
          </motion.button>
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-brand-tint px-2.5 py-0.5 font-semibold text-brand-strong">
              {product.brand}
            </span>
            <span className="ltr-isolate font-mono font-medium text-subtle">
              {product.unit_label}
            </span>
            {product.reviews_count > 0 && (
              <span className="ltr-isolate inline-flex items-center gap-1 font-mono text-xs font-semibold text-ink">
                <Star className="h-3.5 w-3.5 fill-star text-star" aria-hidden="true" />
                {Number(product.rating_avg).toFixed(1)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <TransitionLink href={`/product/${product.slug}`} className="group min-w-0">
              <h3 className="line-clamp-1 font-display text-base font-bold text-ink transition group-hover:text-brand">
                {name}
              </h3>
            </TransitionLink>
            <div className="ltr-isolate flex items-baseline gap-2 font-mono">
              {hasSale && (
                <span className="text-xs text-subtle line-through">
                  {formatEgp(product.price_egp, locale)}
                </span>
              )}
              <span className="text-base font-bold text-brand-strong">
                {formatEgp(effectivePrice, locale)}
              </span>
            </div>
          </div>

          {description && (
            <p className="line-clamp-2 text-xs leading-relaxed text-muted">{description}</p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch">
          {qty > 0 ? (
            <div className="inline-flex h-10 items-center justify-between gap-2 rounded-full bg-stepper-bg px-2 text-stepper-fg">
              <motion.button
                type="button"
                whileTap={{ scale: 0.85 }}
                onClick={() => (qty === 1 ? removeItem(product.id) : setQuantity(product.id, qty - 1))}
                aria-label="Decrease quantity"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full hover:bg-white/15"
              >
                {qty === 1 ? <Trash2 className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
              </motion.button>
              <motion.span
                key={qty}
                initial={{ scale: 0.75 }}
                animate={{ scale: 1 }}
                transition={SPRING_SNAPPY}
                className="ltr-isolate min-w-5 text-center font-mono text-sm font-bold"
              >
                {formatInteger(qty)}
              </motion.span>
              <motion.button
                type="button"
                whileTap={{ scale: 0.85 }}
                onClick={() => setQuantity(product.id, qty + 1)}
                disabled={qty >= product.stock_quantity}
                aria-label="Increase quantity"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full hover:bg-white/15 disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
              </motion.button>
            </div>
          ) : (
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
              onClick={handleAdd}
              disabled={outOfStock}
              className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{outOfStock ? t.outOfStock : t.addToCart}</span>
            </motion.button>
          )}
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} transition={SPRING_SNAPPY}>
            <TransitionLink
              href={`/product/${product.slug}`}
              className="inline-flex h-10 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border border-outline bg-surface-raised px-3 text-xs font-semibold text-ink transition hover:border-brand hover:text-brand"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.showDetails}</span>
            </TransitionLink>
          </motion.div>
        </div>
      </motion.article>
    );
  }

  return (
    <motion.article
      layout
      whileHover={{ y: -4 }}
      transition={SPRING_SNAPPY}
      className="glow-card flex flex-col overflow-hidden rounded-2xl p-2.5"
    >
      <div className="relative aspect-4/3 w-full overflow-hidden rounded-xl bg-surface-raised">
        <TransitionLink href={`/product/${product.slug}`} className="block h-full w-full">
          <Image
            src={product.image_url}
            alt={name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition duration-300 hover:scale-105"
          />
        </TransitionLink>
        {discountPercent && (
          <span className="discount-ribbon" dir="ltr">
            -{discountPercent}% OFF
          </span>
        )}
        <motion.button
          type="button"
          whileHover={{ scale: 1.12 }}
          whileTap={{ scale: 0.82 }}
          transition={SPRING_SNAPPY}
          onClick={() => void toggleFavorite(product.id)}
          aria-pressed={favorited}
          aria-label={favorited ? t.removeFavoriteAria : t.addFavoriteAria}
          className="absolute inset-e-2.5 top-2.5 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-surface/92 shadow-sm backdrop-blur-xs"
        >
          <Heart
            className={`h-4 w-4 transition-colors ${favorited ? "fill-heart text-heart" : "text-muted"}`}
            aria-hidden="true"
          />
        </motion.button>
        {(outOfStock || lowStock) && (
          <span
            className={`absolute bottom-2 inset-s-2 rounded-full px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-xs ${
              outOfStock
                ? "bg-danger-tint/95 text-danger"
                : "bg-surface/90 text-ink"
            }`}
          >
            {outOfStock
              ? t.outOfStock
              : interpolate(t.lowStock, { count: product.stock_quantity })}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-2 pt-3">
        <div className="mb-1 flex items-center justify-between gap-2 text-xs">
          <span className="truncate font-semibold text-brand-strong">{product.brand}</span>
          <span className="ltr-isolate shrink-0 rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[11px] text-subtle">
            {product.unit_label}
          </span>
        </div>

        <TransitionLink href={`/product/${product.slug}`} className="group">
          <h3 className="line-clamp-1 font-display text-sm font-bold leading-snug text-ink transition group-hover:text-brand sm:text-base">
            {name}
          </h3>
        </TransitionLink>

        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="ltr-isolate flex flex-wrap items-baseline gap-1.5 font-mono">
            {hasSale && (
              <span className="text-xs text-subtle line-through">
                {formatEgp(product.price_egp, locale)}
              </span>
            )}
            <span className="text-base font-bold text-brand-strong">
              {formatEgp(effectivePrice, locale)}
            </span>
          </div>
          {product.reviews_count > 0 && (
            <span className="ltr-isolate inline-flex items-center gap-1 font-mono text-xs font-semibold text-muted">
              <Star className="h-3.5 w-3.5 fill-star text-star" aria-hidden="true" />
              {Number(product.rating_avg).toFixed(1)}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center gap-2 pt-3.5">
          {qty > 0 ? (
            <div className="flex h-10 flex-1 items-center justify-between rounded-full bg-stepper-bg px-2 text-stepper-fg">
              <motion.button
                type="button"
                whileTap={{ scale: 0.85 }}
                onClick={() => (qty === 1 ? removeItem(product.id) : setQuantity(product.id, qty - 1))}
                aria-label="Decrease quantity"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full hover:bg-white/15"
              >
                {qty === 1 ? <Trash2 className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
              </motion.button>
              <motion.span
                key={qty}
                initial={{ scale: 0.75 }}
                animate={{ scale: 1 }}
                transition={SPRING_SNAPPY}
                className="ltr-isolate font-mono text-sm font-bold"
              >
                {formatInteger(qty)}
              </motion.span>
              <motion.button
                type="button"
                whileTap={{ scale: 0.85 }}
                onClick={() => setQuantity(product.id, qty + 1)}
                disabled={qty >= product.stock_quantity}
                aria-label="Increase quantity"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full hover:bg-white/15 disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
              </motion.button>
            </div>
          ) : (
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
              onClick={handleAdd}
              disabled={outOfStock}
              className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand px-3 text-xs font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{outOfStock ? t.outOfStock : t.addToCart}</span>
            </motion.button>
          )}

          <motion.div whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.93 }} transition={SPRING_SNAPPY}>
            <TransitionLink
              href={`/product/${product.slug}`}
              aria-label={`${t.showDetails} ${name}`}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-outline bg-surface-raised px-3 text-xs font-semibold text-ink transition hover:border-brand hover:text-brand"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
            </TransitionLink>
          </motion.div>
        </div>
      </div>
    </motion.article>
  );
}
