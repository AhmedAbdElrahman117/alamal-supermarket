import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  CategoryRow,
  OfferWithLinks,
  ProductReviewRow,
  ProductRow,
  ProductWithCategory,
} from "./types";

export async function fetchActiveCategoriesServer(): Promise<CategoryRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("display_order", { ascending: true });
  if (error || !data) return [];
  return data;
}

export async function fetchActiveOffersServer(): Promise<OfferWithLinks[]> {
  const supabase = await createSupabaseServerClient();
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
}

export async function fetchFeaturedProductsServer(limit = 12): Promise<ProductRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("is_available", true)
    .order("sale_price_egp", { ascending: true, nullsFirst: false })
    .order("rating_avg", { ascending: false })
    .order("name_en", { ascending: true })
    .limit(limit);
  if (error || !data) return [];
  return data;
}

export async function fetchCategoryAndProductsServer(slug: string): Promise<{
  categories: CategoryRow[];
  activeCategory: CategoryRow | null;
  products: ProductRow[];
}> {
  const supabase = await createSupabaseServerClient();
  const categories = await fetchActiveCategoriesServer();
  const activeCategory = slug === "all" ? null : categories.find((c) => c.slug === slug) ?? null;

  let query = supabase
    .from("products")
    .select("*")
    .eq("is_available", true)
    .order("sale_price_egp", { ascending: true, nullsFirst: false })
    .order("name_en", { ascending: true });

  if (activeCategory) {
    query = query.eq("category_id", activeCategory.id);
  }

  const { data } = await query;
  return {
    categories,
    activeCategory,
    products: data ?? [],
  };
}

export async function fetchProductDetailServer(slug: string): Promise<{
  product: ProductWithCategory | null;
  reviews: ProductReviewRow[];
  related: ProductRow[];
}> {
  const supabase = await createSupabaseServerClient();
  const { data: productData, error } = await supabase
    .from("products")
    .select("*, category:categories(id,slug,name_en,name_ar)")
    .eq("slug", slug)
    .eq("is_available", true)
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
      .neq("id", product.id)
      .limit(4),
  ]);

  return {
    product,
    reviews: reviews ?? [],
    related: related ?? [],
  };
}

export async function fetchDiscountedProductsServer(): Promise<ProductRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("is_available", true)
    .not("sale_price_egp", "is", null)
    .order("name_en", { ascending: true });
  if (error || !data) return [];
  return data;
}
