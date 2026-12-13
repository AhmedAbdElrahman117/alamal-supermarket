"use client";

import React from "react";
import { Heart } from "lucide-react";
import type { ProductRow } from "@/lib/catalog/types";
import { ProductCard } from "./ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { useFavorites, useLocale } from "@/providers/AppProviders";

export function FavoritesView({ initialProducts }: { initialProducts: ProductRow[] }) {
  const { t } = useLocale();
  const { favoriteIds } = useFavorites();

  // Filter live as the user un-favorites items so the grid responds instantly
  const visibleProducts = initialProducts.filter((p) => favoriteIds.has(p.id));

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
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visibleProducts.map((product) => (
            <ProductCard key={product.id} product={product} layout="grid" />
          ))}
        </div>
      )}
    </div>
  );
}
