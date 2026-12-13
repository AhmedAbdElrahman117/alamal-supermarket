import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type {
  BannerRow,
  CategoryRow,
  OfferWithLinks,
  ProductReviewRow,
  ProductRow,
  ProductWithCategory,
} from "./types";

function createPublicCatalogClient() {
  const { url, publishableKey } = getSupabaseEnv();
  return createClient<Database>(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export const CATALOG_REVALIDATE_SECONDS = 1800; // 30 minutes

export const fetchActiveBannersServer = unstable_cache(
  async (): Promise<BannerRow[]> => {
    const supabase = createPublicCatalogClient();
    const nowIso = new Date().toISOString();
    const { data, error } = await supabase
      .from("banners")
      .select("*")
      .eq("is_active", true)
      .or(`starts_at.is.null,starts_at.lte.${nowIso}`)
      .or(`ends_at.is.null,ends_at.gt.${nowIso}`)
      .order("display_order", { ascending: true });
    if (error || !data) return [];
    return data;
  },
  ["active-banners-v1"],
  { revalidate: CATALOG_REVALIDATE_SECONDS, tags: ["catalog", "banners"] }
);

export const fetchActiveCategoriesServer = unstable_cache(
  async (): Promise<CategoryRow[]> => {
    const supabase = createPublicCatalogClient();
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true });
    if (error || !data) return [];
    return data;
  },
  ["active-categories-v2"],
  { revalidate: CATALOG_REVALIDATE_SECONDS, tags: ["catalog", "categories"] }
);

export const fetchActiveOffersServer = unstable_cache(
  async (): Promise<OfferWithLinks[]> => {
    const supabase = createPublicCatalogClient();
    const nowIso = new Date().toISOString();
    const { data, error } = await supabase
      .from("offers")
      .select(
        "*, product:products(id,slug,name_en,name_ar,price_egp,sale_price_egp), category:categories(id,slug,name_en,name_ar)"
      )
      .eq("is_active", true)
      .lte("starts_at", nowIso)
      .gt("ends_at", nowIso)
      .order("ends_at", { ascending: true });

    if (error || !data) return [];
    return data as unknown as OfferWithLinks[];
  },
  ["active-offers-v2"],
  { revalidate: CATALOG_REVALIDATE_SECONDS, tags: ["catalog", "offers"] }
);

export const fetchFeaturedProductsServer = unstable_cache(
  async (limit = 12): Promise<ProductRow[]> => {
    const supabase = createPublicCatalogClient();
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_available", true)
      .eq("is_visible", true)
      .order("sale_price_egp", { ascending: true, nullsFirst: false })
      .order("rating_avg", { ascending: false })
      .order("name_en", { ascending: true })
      .limit(limit);
    if (error || !data) return [];
    return data;
  },
  ["featured-products-v3"],
  { revalidate: CATALOG_REVALIDATE_SECONDS, tags: ["catalog", "products"] }
);

export type CatalogSortMode = "featured" | "price_asc" | "price_desc" | "rating" | "name";

export const PRODUCTS_PAGE_SIZE = 20;

export async function fetchCategoryAndProductsServer(
  slug: string,
  options?: {
    page?: number;
    pageSize?: number;
    search?: string;
    sort?: CatalogSortMode;
  }
): Promise<{
  categories: CategoryRow[];
  activeCategory: CategoryRow | null;
  products: ProductRow[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  const supabase = createPublicCatalogClient();
  const categories = await fetchActiveCategoriesServer();
  const activeCategory = slug === "all" ? null : categories.find((c) => c.slug === slug) ?? null;

  const pageSize = Math.max(1, Math.min(50, options?.pageSize ?? PRODUCTS_PAGE_SIZE));
  const requestedPage = Math.max(1, Math.floor(options?.page ?? 1));
  const rawSearch = (options?.search ?? "").trim();
  const sort: CatalogSortMode = options?.sort ?? "featured";

  let query = supabase
    .from("products")
    .select("*", { count: "exact" })
    .eq("is_available", true)
    .eq("is_visible", true);

  if (activeCategory) {
    query = query.eq("category_id", activeCategory.id);
  }

  if (rawSearch) {
    // Strip characters that could break PostgREST `.or()` filter syntax
    const safeTerm = rawSearch.replace(/[(),.%*\\]/g, " ").trim();
    if (safeTerm) {
      const pattern = `%${safeTerm}%`;
      query = query.or(
        `name_en.ilike.${pattern},name_ar.ilike.${pattern},brand.ilike.${pattern},description_en.ilike.${pattern},description_ar.ilike.${pattern}`
      );
    }
  }

  switch (sort) {
    case "price_asc":
      query = query.order("price_egp", { ascending: true }).order("name_en", { ascending: true });
      break;
    case "price_desc":
      query = query.order("price_egp", { ascending: false }).order("name_en", { ascending: true });
      break;
    case "rating":
      query = query.order("rating_avg", { ascending: false }).order("reviews_count", { ascending: false });
      break;
    case "name":
      query = query.order("name_en", { ascending: true });
      break;
    default:
      query = query
        .order("sale_price_egp", { ascending: true, nullsFirst: false })
        .order("name_en", { ascending: true });
      break;
  }

  const from = (requestedPage - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count } = await query.range(from, to);
  const totalCount = count ?? (data?.length ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return {
    categories,
    activeCategory,
    products: data ?? [],
    totalCount,
    page: Math.min(requestedPage, totalPages),
    pageSize,
    totalPages,
  };
}

export async function fetchProductDetailServer(slug: string): Promise<{
  product: ProductWithCategory | null;
  reviews: ProductReviewRow[];
  related: ProductRow[];
}> {
  const supabase = createPublicCatalogClient();
  const { data: productData, error } = await supabase
    .from("products")
    .select("*, category:categories(id,slug,name_en,name_ar)")
    .eq("slug", slug)
    .eq("is_available", true)
    .eq("is_visible", true)
    .maybeSingle();

  if (error || !productData) {
    return { product: null, reviews: [], related: [] };
  }

  const product = productData as unknown as ProductWithCategory;

  const [{ data: reviews }, { data: related }] = await Promise.all([
    supabase
      .from("product_reviews")
      .select("*")
      .eq("product_id", product.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("products")
      .select("*")
      .eq("category_id", product.category_id)
      .eq("is_available", true)
      .eq("is_visible", true)
      .neq("id", product.id)
      .limit(4),
  ]);

  return {
    product,
    reviews: reviews ?? [],
    related: related ?? [],
  };
}

export const fetchDiscountedProductsServer = unstable_cache(
  async (): Promise<ProductRow[]> => {
    const supabase = createPublicCatalogClient();
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_available", true)
      .eq("is_visible", true)
      .not("sale_price_egp", "is", null)
      .order("name_en", { ascending: true });
    if (error || !data) return [];
    return data;
  },
  ["discounted-products-v3"],
  { revalidate: CATALOG_REVALIDATE_SECONDS, tags: ["catalog", "products", "offers"] }
);
