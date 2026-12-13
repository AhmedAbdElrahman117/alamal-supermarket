import React from "react";
import { notFound } from "next/navigation";
import { CategoryBrowser } from "@/components/catalog/CategoryBrowser";
import {
  PRODUCTS_PAGE_SIZE,
  fetchCategoryAndProductsServer,
  type CatalogSortMode,
} from "@/lib/catalog/queries.server";

export const dynamic = "force-dynamic";

const VALID_SORTS = new Set<CatalogSortMode>([
  "featured",
  "price_asc",
  "price_desc",
  "rating",
  "name",
]);

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string; q?: string; sort?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);

  const parsedPage = Number.parseInt(sp.page ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const search = (sp.q ?? "").trim();
  const sort: CatalogSortMode = VALID_SORTS.has(sp.sort as CatalogSortMode)
    ? (sp.sort as CatalogSortMode)
    : "featured";

  const { categories, activeCategory, products, totalCount, pageSize, totalPages } =
    await fetchCategoryAndProductsServer(slug, {
      page,
      pageSize: PRODUCTS_PAGE_SIZE,
      search,
      sort,
    });

  if (slug !== "all" && !activeCategory) {
    notFound();
  }

  return (
    <CategoryBrowser
      slug={slug}
      categories={categories}
      activeCategory={activeCategory}
      initialProducts={products}
      totalCount={totalCount}
      currentPage={Math.min(page, totalPages)}
      totalPages={totalPages}
      pageSize={pageSize}
      initialSearch={search}
      initialSort={sort}
    />
  );
}
