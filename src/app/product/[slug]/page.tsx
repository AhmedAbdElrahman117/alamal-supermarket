import React from "react";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";
import { fetchProductDetailServer } from "@/lib/catalog/queries.server";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { product, reviews, related } = await fetchProductDetailServer(slug);

  if (!product) {
    notFound();
  }

  return (
    <ProductDetailClient
      product={product}
      initialReviews={reviews}
      relatedProducts={related}
    />
  );
}
