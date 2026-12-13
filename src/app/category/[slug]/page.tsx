import React from "react";
import { notFound } from "next/navigation";
import { CategoryBrowser } from "@/components/catalog/CategoryBrowser";
import { fetchCategoryAndProductsServer } from "@/lib/catalog/queries.server";

export const dynamic = "force-dynamic";

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { categories, activeCategory, products } = await fetchCategoryAndProductsServer(slug);

  if (slug !== "all" && !activeCategory) {
    notFound();
  }

  return (
    <CategoryBrowser
      slug={slug}
      categories={categories}
      activeCategory={activeCategory}
      initialProducts={products}
    />
  );
}
