import React from "react";
import { OffersView } from "@/components/catalog/OffersView";
import {
  fetchActiveOffersServer,
  fetchDiscountedProductsServer,
} from "@/lib/catalog/queries.server";

export const dynamic = "force-dynamic";

export default async function OffersPage() {
  const [offers, discountedProducts] = await Promise.all([
    fetchActiveOffersServer(),
    fetchDiscountedProductsServer(),
  ]);

  return <OffersView offers={offers} discountedProducts={discountedProducts} />;
}
