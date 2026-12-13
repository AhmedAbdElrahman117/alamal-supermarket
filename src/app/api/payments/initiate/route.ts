import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPaymentGatewayAdapter } from "@/lib/payments";
import type { CardBrand, EgyptianPaymentMethod } from "@/lib/payments/types";

const initiateBodySchema = z.object({
  orderId: z.string().uuid(),
});

/**
 * Gateway-ready payment initiation hook.
 * Validates authenticated customer + order ownership, then delegates to PaymentGatewayAdapter.
 */
export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = initiateBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid orderId" }, { status: 400 });
  }

  const { data: order, error } = await supabase
    .from("orders")
    .select("*")
    .eq("id", parsed.data.orderId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const adapter = getPaymentGatewayAdapter();
  const result = await adapter.initiatePayment({
    orderId: order.id,
    orderNumber: order.order_number,
    amountEgp: Number(order.total_egp),
    method: order.payment_method as EgyptianPaymentMethod,
    customerEmail: user.email || "",
    customerPhone: order.delivery_phone,
    walletLast4: order.payment_wallet_last4 || undefined,
    cardLast4: order.card_last4 || undefined,
    cardBrand: (order.card_brand as CardBrand | null) || undefined,
  });

  await supabase.rpc("attach_payment_reference", {
    p_order_id: order.id,
    p_payment_reference: result.paymentReference,
  });

  return NextResponse.json({
    provider: adapter.providerName,
    ...result,
  });
}
