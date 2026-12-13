"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Heart,
  Loader2,
  Minus,
  Plus,
  Send,
  ShoppingBag,
  ShoppingCart,
  Star,
  Trash2,
} from "lucide-react";
import type { ProductReviewRow, ProductRow, ProductWithCategory } from "@/lib/catalog/types";
import { ProductCard } from "@/components/catalog/ProductCard";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { invalidateCachePrefix, setCache } from "@/lib/cache/local-cache";
import {
  formatEgp,
  formatInteger,
  formatShortDate,
  getDiscountPercent,
  interpolate,
} from "@/lib/i18n/formatters";
import { useAuth, useCart, useFavorites, useLocale, useToast } from "@/providers/AppProviders";
import { useLiveDiscounts } from "@/providers/LiveDiscountsProvider";
import {
  MotionSection,
  MotionStaggerGrid,
  MotionStaggerItem,
  SPRING_SNAPPY,
  TransitionLink,
  startSafeViewTransition,
} from "@/components/motion/MotionPrimitives";

interface ProductDetailClientProps {
  product: ProductWithCategory;
  initialReviews: ProductReviewRow[];
  relatedProducts: ProductRow[];
}

export function ProductDetailClient({
  product: initialProduct,
  initialReviews,
  relatedProducts,
}: ProductDetailClientProps) {
  const router = useRouter();
  const { locale, t } = useLocale();
  const { authUserId, isProfileComplete, openAuthPrompt } = useAuth();
  const { addItem, setQuantity, removeItem, getQuantity } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { pushToast } = useToast();
  const { applyLiveProduct } = useLiveDiscounts();
  const product = applyLiveProduct(initialProduct);
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const [reviews, setReviews] = useState<ProductReviewRow[]>(initialReviews);
  const ownReview = useMemo(
    () => (authUserId ? reviews.find((r) => r.user_id === authUserId) ?? null : null),
    [authUserId, reviews]
  );

  const [rating, setRating] = useState<number>(ownReview?.rating ?? 0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState<string>(ownReview?.comment ?? "");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [deletingReview, setDeletingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    setCache(`products:detail:${product.slug}`, product);
  }, [product]);

  useEffect(() => {
    if (ownReview) {
      setRating(ownReview.rating);
      setComment(ownReview.comment ?? "");
    }
  }, [ownReview]);

  const name = locale === "ar" ? product.name_ar : product.name_en;
  const description = locale === "ar" ? product.description_ar : product.description_en;
  const categoryName = product.category
    ? locale === "ar"
      ? product.category.name_ar
      : product.category.name_en
    : "";
  const hasSale =
    typeof product.sale_price_egp === "number" && product.sale_price_egp < product.price_egp;
  const effectivePrice =
    hasSale && product.sale_price_egp ? product.sale_price_egp : product.price_egp;
  const discountPercent = getDiscountPercent(product.price_egp, product.sale_price_egp);
  const outOfStock = product.stock_quantity <= 0;
  const qty = getQuantity(product.id);
  const favorited = isFavorite(product.id);

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return Number(product.rating_avg || 0);
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return Math.round((sum / reviews.length) * 10) / 10;
  }, [product.rating_avg, reviews]);

  function addCurrentProduct() {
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
  }

  function handleBuyNow() {
    if (outOfStock) return;
    if (qty === 0) {
      addCurrentProduct();
    }
    if (!authUserId) {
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

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setReviewError(null);

    if (!authUserId) {
      openAuthPrompt("review", `/product/${product.slug}`);
      return;
    }
    if (!isProfileComplete) {
      router.push(`/auth/complete-profile?next=${encodeURIComponent(`/product/${product.slug}`)}`);
      return;
    }
    if (rating < 1 || rating > 5) {
      setReviewError("Please select a star rating between 1 and 5.");
      return;
    }

    setSubmittingReview(true);
    try {
      const cleanComment = comment.trim() || null;
      if (ownReview) {
        const { data, error } = await supabase
          .from("product_reviews")
          .update({ rating, comment: cleanComment })
          .eq("id", ownReview.id)
          .select("*")
          .single();
        if (error) {
          setReviewError(error.message);
          return;
        }
        setReviews((prev) => prev.map((r) => (r.id === data.id ? data : r)));
      } else {
        const { data, error } = await supabase
          .from("product_reviews")
          .insert({
            product_id: product.id,
            user_id: authUserId,
            rating,
            comment: cleanComment,
          })
          .select("*")
          .single();
        if (error) {
          setReviewError(error.message);
          return;
        }
        setReviews((prev) => [data, ...prev]);
      }

      invalidateCachePrefix("products:");
      pushToast(t.reviewSavedToast, "success");
    } finally {
      setSubmittingReview(false);
    }
  }

  async function handleDeleteReview() {
    if (!ownReview) return;
    setDeletingReview(true);
    try {
      const { error } = await supabase.from("product_reviews").delete().eq("id", ownReview.id);
      if (error) {
        setReviewError(error.message);
        return;
      }
      setReviews((prev) => prev.filter((r) => r.id !== ownReview.id));
      setRating(0);
      setComment("");
      invalidateCachePrefix("products:");
      pushToast(t.reviewDeletedToast, "info");
    } finally {
      setDeletingReview(false);
    }
  }

  return (
    <div className="space-y-12">
      <div>
        <TransitionLink
          href={product.category ? `/category/${product.category.slug}` : "/category/all"}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-brand-strong"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          <span>
            {categoryName
              ? interpolate(t.backToAisle, { name: categoryName })
              : t.backToStore}
          </span>
        </TransitionLink>
      </div>

      {/* Product Hero */}
      <section className="grid grid-cols-1 gap-8 rounded-3xl border border-outline bg-surface p-5 sm:p-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="relative aspect-4/3 w-full overflow-hidden rounded-2xl bg-surface-raised">
            <Image
              src={product.image_url}
              alt={name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
            {discountPercent && (
              <span className="discount-ribbon is-detail" dir="ltr">
                -{discountPercent}% OFF
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-6 lg:col-span-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {categoryName && (
                <TransitionLink
                  href={`/category/${product.category?.slug || "all"}`}
                  className="rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold text-brand-strong transition hover:brightness-95"
                >
                  {categoryName}
                </TransitionLink>
              )}
              <span className="rounded-full border border-outline bg-surface-raised px-3 py-1 text-xs font-semibold text-ink">
                {product.brand}
              </span>
              <span className="ltr-isolate rounded-full border border-outline bg-surface-raised px-3 py-1 font-mono text-xs font-semibold text-muted">
                {product.unit_label}
              </span>
            </div>

            <h1 className="font-display text-2xl font-bold text-ink sm:text-4xl">{name}</h1>

            <div className="flex flex-wrap items-center justify-between gap-4 border-y border-outline py-4">
              <div className="ltr-isolate flex items-baseline gap-3 font-mono">
                {hasSale && (
                  <span className="text-lg text-subtle line-through">
                    {formatEgp(product.price_egp, locale)}
                  </span>
                )}
                <span className="text-3xl font-bold text-brand-strong">
                  {formatEgp(effectivePrice, locale)}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="ltr-isolate inline-flex items-center gap-1 font-mono text-sm font-bold text-ink">
                  <Star className="h-4 w-4 fill-star text-star" aria-hidden="true" />
                  {avgRating.toFixed(1)}
                  <span className="font-sans text-xs font-medium text-muted">
                    ({interpolate(t.reviewsCountText, { count: reviews.length })})
                  </span>
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    outOfStock
                      ? "bg-danger-tint text-danger"
                      : "bg-success-tint text-success"
                  }`}
                >
                  {outOfStock ? t.outOfStock : t.inStock}
                </span>
              </div>
            </div>

            {description && (
              <p className="text-sm leading-relaxed text-muted sm:text-base">{description}</p>
            )}
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-3">
            {qty > 0 ? (
              <div className="inline-flex h-12 min-w-36 items-center justify-between rounded-full bg-stepper-bg px-3 text-stepper-fg">
                <button
                  type="button"
                  onClick={() => (qty === 1 ? removeItem(product.id) : setQuantity(product.id, qty - 1))}
                  aria-label="Decrease quantity"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full hover:bg-white/15"
                >
                  {qty === 1 ? <Trash2 className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
                </button>
                <span className="ltr-isolate font-mono text-base font-bold">
                  {formatInteger(qty)}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity(product.id, qty + 1)}
                  disabled={qty >= product.stock_quantity}
                  aria-label="Increase quantity"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full hover:bg-white/15 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <motion.button
                type="button"
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.97 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  if (outOfStock) return;
                  addCurrentProduct();
                  pushToast(t.addedToCart, "success");
                }}
                disabled={outOfStock}
                className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShoppingCart className="h-4 w-4 text-white" aria-hidden="true" />
                <span>{outOfStock ? t.outOfStock : t.addToCart}</span>
              </motion.button>
            )}

            <motion.button
              type="button"
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={SPRING_SNAPPY}
              onClick={handleBuyNow}
              disabled={outOfStock}
              className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-brand bg-brand-tint px-5 text-sm font-semibold text-brand-strong transition hover:bg-brand hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>{t.buyNow}</span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.86 }}
              transition={SPRING_SNAPPY}
              onClick={() => void toggleFavorite(product.id)}
              aria-pressed={favorited}
              aria-label={favorited ? t.removeFavoriteAria : t.addFavoriteAria}
              className={`inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl border transition-colors ${
                favorited
                  ? "border-heart/50 bg-heart/10 text-heart"
                  : "border-outline bg-surface-raised text-muted hover:border-heart hover:text-heart"
              }`}
            >
              <Heart className={`h-5 w-5 ${favorited ? "fill-heart text-heart" : ""}`} />
            </motion.button>
          </div>
        </div>
      </section>

      {/* Ratings & Reviews */}
      <section aria-labelledby="reviews-heading" className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="rounded-2xl border border-outline bg-surface p-6 lg:col-span-5">
          <h2 className="font-display text-lg font-bold text-ink">{t.writeReviewTitle}</h2>
          <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-muted">{t.yourRating}</span>
              <div className="flex items-center gap-1" role="radiogroup" aria-label={t.yourRating}>
                {[1, 2, 3, 4, 5].map((starValue) => {
                  const active = (hoverRating || rating) >= starValue;
                  return (
                    <button
                      key={starValue}
                      type="button"
                      role="radio"
                      aria-checked={rating === starValue}
                      aria-label={`${starValue} stars`}
                      onMouseEnter={() => setHoverRating(starValue)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(starValue)}
                      className="cursor-pointer rounded-lg p-1 transition hover:scale-110"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          active ? "fill-star text-star" : "text-outline"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea
              rows={3}
              dir="auto"
              maxLength={1000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t.reviewPlaceholder}
              className="glow-input w-full rounded-xl p-3 text-sm text-ink outline-none"
            />

            {reviewError && (
              <p role="alert" className="rounded-xl bg-danger-tint/60 px-3 py-2 text-xs font-semibold text-danger">
                {reviewError}
              </p>
            )}

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={submittingReview}
                className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition hover:brightness-105 disabled:opacity-60"
              >
                {submittingReview ? (
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                ) : (
                  <Send className="h-4 w-4 text-white" />
                )}
                <span>{ownReview ? t.updateReviewBtn : t.postReviewBtn}</span>
              </button>

              {ownReview && (
                <button
                  type="button"
                  onClick={() => void handleDeleteReview()}
                  disabled={deletingReview}
                  className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-danger/40 bg-danger-tint/40 px-3.5 text-xs font-semibold text-danger transition hover:bg-danger-tint"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>{t.deleteReviewBtn}</span>
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <h2 id="reviews-heading" className="font-display text-xl font-bold text-ink">
            {t.reviewsTitle} ({reviews.length})
          </h2>

          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-outline bg-surface p-8 text-center text-sm text-muted">
              {t.reviewsEmpty}
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="rounded-2xl border border-outline bg-surface p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-bold text-ink">
                        {rev.reviewer_name}
                      </span>
                      <span className="ltr-isolate inline-flex items-center gap-0.5 text-xs font-bold text-star">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="h-3.5 w-3.5 fill-star text-star" />
                        ))}
                      </span>
                    </div>
                    <time className="text-xs text-subtle">
                      {formatShortDate(rev.created_at, locale)}
                    </time>
                  </div>
                  {rev.comment && (
                    <p dir="auto" className="mt-2 text-sm leading-relaxed text-muted">
                      {rev.comment}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <MotionSection className="space-y-5">
          <h2 className="font-display text-2xl font-bold text-ink">
            {categoryName || t.popularProductsTitle}
          </h2>
          <MotionStaggerGrid className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((rel) => (
              <MotionStaggerItem key={rel.id}>
                <ProductCard product={rel} layout="grid" />
              </MotionStaggerItem>
            ))}
          </MotionStaggerGrid>
        </MotionSection>
      )}
    </div>
  );
}
