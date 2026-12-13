import React from "react";
import { HomeView } from "@/components/catalog/HomeView";
import {
  fetchActiveBannersServer,
  fetchActiveCategoriesServer,
  fetchActiveOffersServer,
  fetchFeaturedProductsServer,
} from "@/lib/catalog/queries.server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [banners, categories, offers, featuredProducts] = await Promise.all([
    fetchActiveBannersServer(),
    fetchActiveCategoriesServer(),
    fetchActiveOffersServer(),
    fetchFeaturedProductsServer(12),
  ]);

  const totalProductsCount = categories.reduce((sum, c) => sum + c.products_count, 0);

  return (
    <HomeView
      banners={banners}
      categories={categories}
      offers={offers}
      featuredProducts={featuredProducts}
      totalProductsCount={totalProductsCount}
    />
  );
}
