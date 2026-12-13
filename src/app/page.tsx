import React from "react";
import { HomeView } from "@/components/catalog/HomeView";
import {
  fetchActiveCategoriesServer,
  fetchActiveOffersServer,
  fetchFeaturedProductsServer,
} from "@/lib/catalog/queries.server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categories, offers, featuredProducts] = await Promise.all([
    fetchActiveCategoriesServer(),
    fetchActiveOffersServer(),
    fetchFeaturedProductsServer(12),
  ]);

  const totalProductsCount = categories.reduce((sum, c) => sum + c.products_count, 0);

  return (
    <HomeView
      categories={categories}
      offers={offers}
      featuredProducts={featuredProducts}
      totalProductsCount={totalProductsCount}
    />
  );
}
