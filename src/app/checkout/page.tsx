import React from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login?next=/checkout");
  }

  const { data: rows } = await supabase.rpc("login_customer");
  const profile = Array.isArray(rows) ? rows[0] : rows;

  if (!profile) {
    redirect("/auth/complete-profile?next=/checkout");
  }

  return <CheckoutClient profile={profile} />;
}
