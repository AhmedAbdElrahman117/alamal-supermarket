"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight, LayoutGrid, List, Search, SearchX } from "lucide-react";
import type { CategoryRow, ProductRow } from "@/lib/catalog/types";
import type { CatalogSortMode } from "@/lib/catalog/queries.server";
import { ProductCard } from "./ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { getLayoutPref, setCache, setLayoutPref } from "@/lib/cache/local-cache";
import { formatInteger, interpolate } from "@/lib/i18n/formatters";
import { useLocale } from "@/providers/AppProviders";
import {
  MotionStaggerGrid,
  MotionStaggerItem,
  SPRING_SNAPPY,
  TransitionLink,
  startSafeViewTransition,
} from "@/components/motion/MotionPrimitives";

interface CategoryBrowserProps {
  slug: string;
  categories: CategoryRow[];
  activeCategory: CategoryRow | null;
  initialProducts: ProductRow[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  initialSearch: string;
  initialSort: CatalogSortMode;
}

function buildCategoryUrl(
  slug: string,
  params: { page?: number; q?: string; sort?: CatalogSortMode }
): string {
  const qs = new URLSearchParams();
  if (params.q && params.q.trim()) qs.set("q", params.q.trim());
  if (params.sort && params.sort !== "featured") qs.set("sort", params.sort);
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  const queryString = qs.toString();
  return queryString ? `/category/${slug}?${queryString}` : `/category/${slug}`;
}

function getVisiblePageNumbers(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function CategoryBrowser({
  slug,
  categories,
  activeCategory,
  initialProducts,
  totalCount,
  currentPage,
  totalPages,
  pageSize,
  initialSearch,
  initialSort,
}: CategoryBrowserProps) {
  const router = useRouter();
  const { locale, t } = useLocale();
  const [search, setSearch] = useState(initialSearch);
  const [sort, setSort] = useState<CatalogSortMode>(initialSort);
  const [layout, setLayout] = useState<"grid" | "list">("grid");

  useEffect(() => {
    setSearch(initialSearch);
  }, [initialSearch]);

  useEffect(() => {
    setSort(initialSort);
  }, [initialSort]);

  useEffect(() => {
    setLayout(getLayoutPref());
    setCache("categories:all", categories);
    setCache(`products:list:${slug}:p${currentPage}`, initialProducts);
  }, [categories, currentPage, initialProducts, slug]);

  // Debounced server-side search syncing to URL (resets to page 1)
  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === initialSearch) return;
    const id = window.setTimeout(() => {
      const nextUrl = buildCategoryUrl(slug, { page: 1, q: trimmed, sort });
      router.replace(nextUrl, { scroll: false });
    }, 300);
    return () => window.clearTimeout(id);
  }, [initialSearch, router, search, slug, sort]);

  const handleSortChange = useCallback(
    (nextSort: CatalogSortMode) => {
      setSort(nextSort);
      const nextUrl = buildCategoryUrl(slug, { page: 1, q: search.trim(), sort: nextSort });
      startSafeViewTransition(() => {
        router.push(nextUrl);
      }, { waitForRouteCommit: true });
    },
    [router, search, slug]
  );

  function handleLayoutChange(next: "grid" | "list") {
    setLayout(next);
    setLayoutPref(next);
  }

  const heading = activeCategory
    ? locale === "ar"
      ? activeCategory.name_ar
      : activeCategory.name_en
    : t.allCategories;

  const rangeStart = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const rangeEnd = Math.min(totalCount, currentPage * pageSize);
  const pageNumbers = getVisiblePageNumbers(currentPage, totalPages);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">{heading}</h1>
          <p className="mt-1 text-sm text-muted">
            {totalCount > pageSize
              ? interpolate(t.paginationShowing, {
                  from: formatInteger(rangeStart),
                  to: formatInteger(rangeEnd),
                  total: formatInteger(totalCount),
                })
              : interpolate(t.itemsCountLabel, { count: totalCount })}
          </p>
        </div>

        {/* Grid / List View Switcher */}
        <div className="inline-flex rounded-xl border border-outline bg-surface p-1">
          <button
            type="button"
            onClick={() => handleLayoutChange("grid")}
            aria-pressed={layout === "grid"}
            className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              layout === "grid" ? "text-white" : "text-muted hover:text-ink"
            }`}
          >
            {layout === "grid" && (
              <motion.span
                layoutId="catalog-layout-pill"
                transition={SPRING_SNAPPY}
                aria-hidden="true"
                className="absolute inset-0 rounded-lg bg-brand"
              />
            )}
            <LayoutGrid className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
            <span className="relative z-10">{t.gridView}</span>
          </button>
          <button
            type="button"
            onClick={() => handleLayoutChange("list")}
            aria-pressed={layout === "list"}
            className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              layout === "list" ? "text-white" : "text-muted hover:text-ink"
            }`}
          >
            {layout === "list" && (
              <motion.span
                layoutId="catalog-layout-pill"
                transition={SPRING_SNAPPY}
                aria-hidden="true"
                className="absolute inset-0 rounded-lg bg-brand"
              />
            )}
            <List className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
            <span className="relative z-10">{t.listView}</span>
          </button>
        </div>
      </header>

      {/* Category Pills */}
      <nav aria-label="Product categories" className="flex flex-wrap items-center gap-2">
        <motion.div whileHover={{ scale: 1.03, y: -1 }} whileTap={{ scale: 0.96 }} transition={SPRING_SNAPPY}>
          <TransitionLink
            href="/category/all"
            className={`relative inline-block rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
              !activeCategory
                ? "border-brand bg-brand text-white shadow-xs"
                : "border-outline bg-surface text-ink hover:border-brand hover:text-brand"
            }`}
          >
            {t.allCategories}
          </TransitionLink>
        </motion.div>
        {categories.map((cat) => {
          const isCurrent = activeCategory?.slug === cat.slug;
          return (
            <motion.div
              key={cat.id}
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
            >
              <TransitionLink
                href={`/category/${cat.slug}`}
                className={`relative inline-block rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                  isCurrent
                    ? "border-brand bg-brand text-white shadow-xs"
                    : "border-outline bg-surface text-ink hover:border-brand hover:text-brand"
                }`}
              >
                {locale === "ar" ? cat.name_ar : cat.name_en} ({cat.products_count})
              </TransitionLink>
            </motion.div>
          );
        })}
      </nav>

      {/* Search + Sort Bar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="glow-input relative flex-1 md:max-w-md rounded-xl">
          <Search
            className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle"
            aria-hidden="true"
          />
          <input
            id="category-search"
            name="q"
            type="search"
            dir="auto"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            className="w-full rounded-xl bg-transparent py-2.5 pe-4 ps-10 text-sm text-ink outline-none placeholder:text-subtle"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted">{t.sortBy}</span>
          {(
            [
              ["featured", t.sortFeatured],
              ["price_asc", t.sortPriceAsc],
              ["price_desc", t.sortPriceDesc],
              ["rating", t.sortRating],
              ["name", t.sortName],
            ] as Array<[CatalogSortMode, string]>
          ).map(([mode, label]) => (
            <motion.button
              key={mode}
              type="button"
              whileHover={{ scale: 1.04, y: -1 }}
              whileTap={{ scale: 0.95 }}
              transition={SPRING_SNAPPY}
              onClick={() => handleSortChange(mode)}
              className={`relative cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                sort === mode
                  ? "border-brand bg-brand text-white shadow-xs"
                  : "border-outline bg-surface text-ink hover:border-brand hover:text-brand"
              }`}
            >
              {label}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Results Grid / List */}
      {initialProducts.length === 0 ? (
        <EmptyState
          icon={<SearchX className="h-7 w-7" />}
          title={t.noProductsTitle}
          description={t.noProductsSubtitle}
          actionLabel={t.resetFilters}
          onAction={() => {
            setSearch("");
            setSort("featured");
            router.push(`/category/${slug}`);
          }}
        />
      ) : layout === "list" ? (
        <MotionStaggerGrid
          key={`list-${slug}-${currentPage}-${sort}-${initialSearch}`}
          className="flex flex-col gap-3.5"
        >
          {initialProducts.map((product) => (
            <MotionStaggerItem key={product.id}>
              <ProductCard product={product} layout="list" />
            </MotionStaggerItem>
          ))}
        </MotionStaggerGrid>
      ) : (
        <MotionStaggerGrid
          key={`grid-${slug}-${currentPage}-${sort}-${initialSearch}`}
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {initialProducts.map((product) => (
            <MotionStaggerItem key={product.id}>
              <ProductCard product={product} layout="grid" />
            </MotionStaggerItem>
          ))}
        </MotionStaggerGrid>
      )}

      {/* Server-Backed Pagination Controls (20 items per page) */}
      {totalPages > 1 && (
        <nav
          aria-label="Products pagination"
          className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-outline bg-surface px-4 py-3.5 sm:flex-row"
        >
          <p className="text-xs font-medium text-muted">
            {interpolate(t.paginationPageOf, {
              page: formatInteger(currentPage),
              total: formatInteger(totalPages),
            })}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {/* Previous Button */}
            {currentPage > 1 ? (
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} transition={SPRING_SNAPPY}>
                <TransitionLink
                  href={buildCategoryUrl(slug, {
                    page: currentPage - 1,
                    q: initialSearch,
                    sort,
                  })}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-outline bg-surface-raised px-3 text-xs font-semibold text-ink transition hover:border-brand hover:text-brand"
                >
                  <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  <span>{t.paginationPrev}</span>
                </TransitionLink>
              </motion.div>
            ) : (
              <span
                aria-disabled="true"
                className="inline-flex h-9 cursor-not-allowed items-center gap-1 rounded-xl border border-outline bg-surface-raised px-3 text-xs font-semibold text-subtle opacity-50"
              >
                <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                <span>{t.paginationPrev}</span>
              </span>
            )}

            {/* Page Numbers */}
            {pageNumbers.map((entry, idx) =>
              entry === "ellipsis" ? (
                <span key={`ellipsis-${idx}`} className="px-1.5 text-xs font-bold text-subtle">
                  …
                </span>
              ) : entry === currentPage ? (
                <span
                  key={entry}
                  aria-current="page"
                  className="ltr-isolate inline-flex h-9 min-w-9 items-center justify-center rounded-xl bg-brand px-2.5 font-mono text-xs font-bold text-white shadow-xs"
                >
                  {formatInteger(entry)}
                </span>
              ) : (
                <motion.div
                  key={entry}
                  whileHover={{ scale: 1.06, y: -1 }}
                  whileTap={{ scale: 0.94 }}
                  transition={SPRING_SNAPPY}
                >
                  <TransitionLink
                    href={buildCategoryUrl(slug, {
                      page: entry,
                      q: initialSearch,
                      sort,
                    })}
                    className="ltr-isolate inline-flex h-9 min-w-9 items-center justify-center rounded-xl border border-outline bg-surface-raised px-2.5 font-mono text-xs font-semibold text-ink transition hover:border-brand hover:text-brand"
                  >
                    {formatInteger(entry)}
                  </TransitionLink>
                </motion.div>
              )
            )}

            {/* Next Button */}
            {currentPage < totalPages ? (
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} transition={SPRING_SNAPPY}>
                <TransitionLink
                  href={buildCategoryUrl(slug, {
                    page: currentPage + 1,
                    q: initialSearch,
                    sort,
                  })}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-outline bg-surface-raised px-3 text-xs font-semibold text-ink transition hover:border-brand hover:text-brand"
                >
                  <span>{t.paginationNext}</span>
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </TransitionLink>
              </motion.div>
            ) : (
              <span
                aria-disabled="true"
                className="inline-flex h-9 cursor-not-allowed items-center gap-1 rounded-xl border border-outline bg-surface-raised px-3 text-xs font-semibold text-subtle opacity-50"
              >
                <span>{t.paginationNext}</span>
                <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </span>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
