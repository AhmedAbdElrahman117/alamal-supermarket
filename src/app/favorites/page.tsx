import React from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { FavoritesView } from "@/components/catalog/FavoritesView";
import type { ProductRow } from "@/lib/catalog/types";

export const dynamic = "force-dynamic";

export default async function FavoritesPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <FavoritesView initialProducts={[]} initialAuthenticated={false} />;
  }

  const { data: rows } = await supabase
    .from("favorites")
    .select("product:products(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const products = (rows ?? [])
    .map((r) => (r as unknown as { product: ProductRow | null }).product)
    .filter((p): p is ProductRow => Boolean(p && p.is_available && p.is_visible));

  return <FavoritesView initialProducts={products} initialAuthenticated={true} />;
}
