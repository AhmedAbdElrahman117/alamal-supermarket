import type { Database } from "@/lib/supabase/database.types";

export type BannerRow = Database["public"]["Tables"]["banners"]["Row"];
export type CategoryRow = Database["public"]["Tables"]["categories"]["Row"];
export type ProductRow = Database["public"]["Tables"]["products"]["Row"];
export type OfferRow = Database["public"]["Tables"]["offers"]["Row"];
export type ProductReviewRow = Database["public"]["Tables"]["product_reviews"]["Row"];
export type OrderRow = Database["public"]["Tables"]["orders"]["Row"];
export type OrderItemRow = Database["public"]["Tables"]["order_items"]["Row"];

export interface ProductWithCategory extends ProductRow {
  category?: Pick<CategoryRow, "id" | "slug" | "name_en" | "name_ar"> | null;
}

export interface OfferWithLinks extends OfferRow {
  product?: Pick<ProductRow, "id" | "slug" | "name_en" | "name_ar" | "price_egp" | "sale_price_egp"> | null;
  category?: Pick<CategoryRow, "id" | "slug" | "name_en" | "name_ar"> | null;
}
