"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { LayoutGrid, List, Search, SearchX } from "lucide-react";
import type { CategoryRow, ProductRow } from "@/lib/catalog/types";
import { ProductCard } from "./ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { getLayoutPref, setCache, setLayoutPref } from "@/lib/cache/local-cache";
import { interpolate } from "@/lib/i18n/formatters";
import { useLocale } from "@/providers/AppProviders";
import {
  MotionStaggerGrid,
  MotionStaggerItem,
  SPRING_SNAPPY,
  TransitionLink,
} from "@/components/motion/MotionPrimitives";

type SortMode = "featured" | "price_asc" | "price_desc" | "rating" | "name";

interface CategoryBrowserProps {
  slug: string;
  categories: CategoryRow[];
  activeCategory: CategoryRow | null;
  initialProducts: ProductRow[];
}

export function CategoryBrowser({
  slug,
  categories,
  activeCategory,
  initialProducts,
}: CategoryBrowserProps) {
  const { locale, t } = useLocale();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSort] = useState<SortMode>("featured");
  const [layout, setLayout] = useState<"grid" | "list">("grid");

  useEffect(() => {
    setLayout(getLayoutPref());
    setCache("categories:all", categories);
    setCache(`products:list:${slug}`, initialProducts);
  }, [categories, initialProducts, slug]);

  // 350ms responsive search debounce
  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedSearch(search.trim().toLowerCase()), 300);
    return () => window.clearTimeout(id);
  }, [search]);

  function handleLayoutChange(next: "grid" | "list") {
    setLayout(next);
    setLayoutPref(next);
  }

  const filteredProducts = useMemo(() => {
    let list = initialProducts;
    if (debouncedSearch) {
      list = list.filter((p) => {
        const hay = `${p.name_en} ${p.name_ar} ${p.brand} ${p.description_en || ""} ${p.description_ar || ""}`.toLowerCase();
        return hay.includes(debouncedSearch);
      });
    }
    const copy = [...list];
    const effective = (p: ProductRow) =>
      p.sale_price_egp && p.sale_price_egp < p.price_egp ? p.sale_price_egp : p.price_egp;

    switch (sort) {
      case "price_asc":
        copy.sort((a, b) => effective(a) - effective(b));
        break;
      case "price_desc":
        copy.sort((a, b) => effective(b) - effective(a));
        break;
      case "rating":
        copy.sort((a, b) => Number(b.rating_avg) - Number(a.rating_avg));
        break;
      case "name":
        copy.sort((a, b) =>
          (locale === "ar" ? a.name_ar : a.name_en).localeCompare(
            locale === "ar" ? b.name_ar : b.name_en
          )
        );
        break;
      default:
        break;
    }
    return copy;
  }, [debouncedSearch, initialProducts, locale, sort]);

  const heading = activeCategory
    ? locale === "ar"
      ? activeCategory.name_ar
      : activeCategory.name_en
    : t.allCategories;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">{heading}</h1>
          <p className="mt-1 text-sm text-muted">
            {interpolate(t.itemsCountLabel, { count: filteredProducts.length })}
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
      <nav aria-label="Supermarket aisles" className="flex flex-wrap items-center gap-2">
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
            ] as Array<[SortMode, string]>
          ).map(([mode, label]) => (
            <motion.button
              key={mode}
              type="button"
              whileHover={{ scale: 1.04, y: -1 }}
              whileTap={{ scale: 0.95 }}
              transition={SPRING_SNAPPY}
              onClick={() => setSort(mode)}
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
      {filteredProducts.length === 0 ? (
        <EmptyState
          icon={<SearchX className="h-7 w-7" />}
          title={t.noProductsTitle}
          description={t.noProductsSubtitle}
          actionLabel={t.resetFilters}
          onAction={() => {
            setSearch("");
            setSort("featured");
          }}
        />
      ) : layout === "list" ? (
        <MotionStaggerGrid className="flex flex-col gap-3.5">
          {filteredProducts.map((product) => (
            <MotionStaggerItem key={product.id}>
              <ProductCard product={product} layout="list" />
            </MotionStaggerItem>
          ))}
        </MotionStaggerGrid>
      ) : (
        <MotionStaggerGrid className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <MotionStaggerItem key={product.id}>
              <ProductCard product={product} layout="grid" />
            </MotionStaggerItem>
          ))}
        </MotionStaggerGrid>
      )}
    </div>
  );
}
