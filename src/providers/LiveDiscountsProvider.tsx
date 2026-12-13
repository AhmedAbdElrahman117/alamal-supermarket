"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  DEFAULT_CATALOG_TTL_MS,
  invalidateCachePrefix,
  purgeExpiredCache,
} from "@/lib/cache/local-cache";
import type { OfferWithLinks, ProductRow } from "@/lib/catalog/types";

export interface LiveProductOverride {
  price_egp?: number;
  sale_price_egp?: number | null;
  stock_quantity?: number;
  is_available?: boolean;
  is_visible?: boolean;
}

interface LiveOfferPatch {
  id: string;
  is_active: boolean;
  starts_at: string;
  ends_at: string;
  discount_percent: number | null;
  discount_amount: number | null;
  product_id: string | null;
  category_id: string | null;
  title_en?: string;
  title_ar?: string;
  description_en?: string | null;
  description_ar?: string | null;
  banner_url?: string | null;
}

interface LiveDiscountsContextValue {
  nowMs: number;
  applyLiveProduct: <T extends ProductRow>(product: T) => T;
  filterLiveOffers: (initialOffers: OfferWithLinks[]) => OfferWithLinks[];
  isOfferCurrentlyActive: (offer: { is_active: boolean; starts_at: string; ends_at: string }) => boolean;
}

const LiveDiscountsContext = createContext<LiveDiscountsContextValue | null>(null);

export function useLiveDiscounts() {
  const ctx = useContext(LiveDiscountsContext);
  if (!ctx) {
    throw new Error("useLiveDiscounts must be used inside LiveDiscountsProvider");
  }
  return ctx;
}

function triggerServerRevalidate(tags: Array<"offers" | "products" | "catalog">) {
  if (typeof window === "undefined") return;
  void fetch("/api/cache/revalidate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tags }),
  }).catch(() => {
    // Non-blocking best-effort server tag invalidation
  });
}

export function LiveDiscountsProvider({
  children,
  onProductPriceChange,
}: {
  children: React.ReactNode;
  onProductPriceChange?: (productId: string, priceEgp: number, salePriceEgp: number | null) => void;
}) {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [productOverrides, setProductOverrides] = useState<Record<string, LiveProductOverride>>({});
  const [offerPatches, setOfferPatches] = useState<Record<string, LiveOfferPatch>>({});
  const [deletedOfferIds, setDeletedOfferIds] = useState<Set<string>>(() => new Set());
  const [trackedOfferEnds, setTrackedOfferEnds] = useState<Array<{ endsAt: number; productId: string | null }>>([]);
  const [expiredOfferProductIds, setExpiredOfferProductIds] = useState<Set<string>>(() => new Set());
  const onPriceChangeRef = useRef(onProductPriceChange);
  onPriceChangeRef.current = onProductPriceChange;

  // Periodic 30-minute cache hygiene & 15s clock heartbeat for live discount expiry
  useEffect(() => {
    const tickId = window.setInterval(() => {
      setNowMs(Date.now());
      purgeExpiredCache();
    }, 15_000);

    const ttlPurgeId = window.setInterval(() => {
      purgeExpiredCache();
    }, Math.min(DEFAULT_CATALOG_TTL_MS, 5 * 60 * 1000));

    return () => {
      window.clearInterval(tickId);
      window.clearInterval(ttlPurgeId);
    };
  }, []);

  // Fetch active offer end-times once so we can schedule an exact-second expiry timer
  useEffect(() => {
    let active = true;
    (async () => {
      const nowIso = new Date().toISOString();
      const { data } = await supabase
        .from("offers")
        .select("id, ends_at, product_id")
        .eq("is_active", true)
        .gt("ends_at", nowIso);
      if (!active || !data) return;
      const items = data
        .map((row) => ({
          endsAt: new Date(row.ends_at).getTime(),
          productId: row.product_id ?? null,
        }))
        .filter((item) => Number.isFinite(item.endsAt) && item.endsAt > Date.now());
      setTrackedOfferEnds(items);
    })();
    return () => {
      active = false;
    };
  }, [supabase]);

  // Exact-millisecond timer for the next soonest offer expiration
  useEffect(() => {
    const upcoming = trackedOfferEnds
      .filter((item) => item.endsAt > nowMs)
      .sort((a, b) => a.endsAt - b.endsAt);
    if (upcoming.length === 0) return;

    const nextExpiry = upcoming[0].endsAt;
    const delay = Math.min(Math.max(250, nextExpiry - Date.now() + 150), 2_147_000_000);

    const timerId = window.setTimeout(() => {
      const current = Date.now();
      setNowMs(current);
      const justExpiredProductIds = trackedOfferEnds
        .filter((item) => item.endsAt <= current && item.productId)
        .map((item) => item.productId as string);

      if (justExpiredProductIds.length > 0) {
        setExpiredOfferProductIds((prev) => {
          const next = new Set(prev);
          justExpiredProductIds.forEach((id) => next.add(id));
          return next;
        });
      }

      invalidateCachePrefix("offers:");
      invalidateCachePrefix("products:");
      triggerServerRevalidate(["offers", "products"]);
    }, delay);

    return () => window.clearTimeout(timerId);
  }, [nowMs, trackedOfferEnds]);

  // Supabase Realtime Streams for `public.offers` and `public.products`
  useEffect(() => {
    const channel = supabase
      .channel("elamal-live-discounts")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "offers" },
        (payload) => {
          invalidateCachePrefix("offers:");
          triggerServerRevalidate(["offers"]);
          setNowMs(Date.now());

          if (payload.eventType === "DELETE") {
            const oldRow = payload.old as { id?: string; product_id?: string | null };
            if (oldRow?.id) {
              setDeletedOfferIds((prev) => new Set(prev).add(oldRow.id!));
            }
            if (oldRow?.product_id) {
              setExpiredOfferProductIds((prev) => new Set(prev).add(oldRow.product_id!));
            }
            return;
          }

          const nextRow = payload.new as LiveOfferPatch;
          if (nextRow?.id) {
            setDeletedOfferIds((prev) => {
              if (!prev.has(nextRow.id)) return prev;
              const copy = new Set(prev);
              copy.delete(nextRow.id);
              return copy;
            });
            setOfferPatches((prev) => ({ ...prev, [nextRow.id]: nextRow }));
            const endTs = new Date(nextRow.ends_at).getTime();
            const activeNow = nextRow.is_active && Number.isFinite(endTs) && endTs > Date.now();
            if (activeNow) {
              setTrackedOfferEnds((prev) => [
                ...prev,
                { endsAt: endTs, productId: nextRow.product_id ?? null },
              ]);
              if (nextRow.product_id) {
                setExpiredOfferProductIds((prev) => {
                  if (!prev.has(nextRow.product_id!)) return prev;
                  const copy = new Set(prev);
                  copy.delete(nextRow.product_id!);
                  return copy;
                });
              }
            } else if (nextRow.product_id) {
              setExpiredOfferProductIds((prev) => new Set(prev).add(nextRow.product_id!));
            }
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "products" },
        (payload) => {
          const row = payload.new as Partial<ProductRow> & { id?: string };
          if (!row?.id) return;

          invalidateCachePrefix("products:");
          triggerServerRevalidate(["products"]);

          setProductOverrides((prev) => ({
            ...prev,
            [row.id!]: {
              price_egp: typeof row.price_egp === "number" ? row.price_egp : prev[row.id!]?.price_egp,
              sale_price_egp:
                row.sale_price_egp === null || typeof row.sale_price_egp === "number"
                  ? row.sale_price_egp
                  : prev[row.id!]?.sale_price_egp,
              stock_quantity:
                typeof row.stock_quantity === "number"
                  ? row.stock_quantity
                  : prev[row.id!]?.stock_quantity,
              is_available:
                typeof row.is_available === "boolean"
                  ? row.is_available
                  : prev[row.id!]?.is_available,
              is_visible:
                typeof row.is_visible === "boolean"
                  ? row.is_visible
                  : prev[row.id!]?.is_visible,
            },
          }));

          if (typeof row.price_egp === "number") {
            onPriceChangeRef.current?.(
              row.id,
              row.price_egp,
              row.sale_price_egp === null || typeof row.sale_price_egp === "number"
                ? row.sale_price_egp
                : null
            );
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase]);

  const isOfferCurrentlyActive = useCallback(
    (offer: { is_active: boolean; starts_at: string; ends_at: string }) => {
      if (!offer.is_active) return false;
      const startMs = new Date(offer.starts_at).getTime();
      const endMs = new Date(offer.ends_at).getTime();
      if (!Number.isFinite(endMs)) return false;
      if (Number.isFinite(startMs) && startMs > nowMs) return false;
      return endMs > nowMs;
    },
    [nowMs]
  );

  const applyLiveProduct = useCallback(
    <T extends ProductRow>(product: T): T => {
      const override = productOverrides[product.id];
      const offerExpired = expiredOfferProductIds.has(product.id);
      if (!override && !offerExpired) return product;
      return {
        ...product,
        price_egp: override?.price_egp !== undefined ? override.price_egp : product.price_egp,
        sale_price_egp: offerExpired
          ? null
          : override?.sale_price_egp !== undefined
            ? override.sale_price_egp
            : product.sale_price_egp,
        stock_quantity:
          override?.stock_quantity !== undefined ? override.stock_quantity : product.stock_quantity,
        is_available:
          override?.is_available !== undefined ? override.is_available : product.is_available,
        is_visible:
          override?.is_visible !== undefined ? override.is_visible : product.is_visible,
      };
    },
    [expiredOfferProductIds, productOverrides]
  );

  const filterLiveOffers = useCallback(
    (initialOffers: OfferWithLinks[]): OfferWithLinks[] => {
      return initialOffers
        .filter((offer) => !deletedOfferIds.has(offer.id))
        .map((offer) => {
          const patch = offerPatches[offer.id];
          return patch ? { ...offer, ...patch } : offer;
        })
        .filter((offer) => isOfferCurrentlyActive(offer));
    },
    [deletedOfferIds, isOfferCurrentlyActive, offerPatches]
  );

  const value = useMemo(
    () => ({
      nowMs,
      applyLiveProduct,
      filterLiveOffers,
      isOfferCurrentlyActive,
    }),
    [applyLiveProduct, filterLiveOffers, isOfferCurrentlyActive, nowMs]
  );

  return <LiveDiscountsContext.Provider value={value}>{children}</LiveDiscountsContext.Provider>;
}
