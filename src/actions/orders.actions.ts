"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createOrderInputSchema } from "@/lib/validation/schemas";
import { getPaymentGatewayAdapter } from "@/lib/payments";
import type { OrderItemRow, OrderRow } from "@/lib/catalog/types";

export interface PlaceOrderResult {
  ok: boolean;
  error?: string;
  isStockError?: boolean;
  orderId?: string;
  orderNumber?: string;
  paymentReference?: string;
  instructions?: string;
}

export async function placeOrderAction(rawInput: unknown): Promise<PlaceOrderResult> {
  // 1. Validate request payload shape
  const parsed = createOrderInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      ok: false,
      error: firstIssue?.message || "Invalid checkout details. Please check your inputs.",
    };
  }

  const supabase = await createSupabaseServerClient();

  // 2. Layer 2 Strict Auth + Completed Profile Check (never trust client state)
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: "Please sign in to place your order." };
  }

  const { data: profileRows, error: profileError } = await supabase.rpc("login_customer");
  const profile = Array.isArray(profileRows) ? profileRows[0] : profileRows;
  if (profileError || !profile) {
    return { ok: false, error: "Please complete your customer profile before ordering." };
  }

  const { items, paymentMethod, paymentWalletLast4, cardLast4, cardBrand, delivery } = parsed.data;

  // 3. Layer 3 Server-Authoritative PostgreSQL create_order RPC (locks stock & computes EGP totals)
  const { data: rpcPayload, error: rpcError } = await supabase.rpc("create_order", {
    p_items: items,
    p_payment_method: paymentMethod,
    p_delivery_governorate: delivery.governorate,
    p_delivery_city: delivery.city,
    p_delivery_address_text: delivery.addressText,
    p_delivery_phone: delivery.phone,
    p_delivery_notes: delivery.notes || undefined,
    p_payment_wallet_last4: paymentWalletLast4 || undefined,
    p_card_last4: cardLast4 || undefined,
    p_card_brand: cardBrand || undefined,
  });

  if (rpcError || !rpcPayload) {
    const isStockError = rpcError?.code === "P0001" || rpcError?.code === "P0002";
    return {
      ok: false,
      isStockError,
      error: rpcError?.message || "Could not create your order right now.",
    };
  }

  const created = rpcPayload as unknown as { order: OrderRow; items: OrderItemRow[] };
  const order = created.order;

  // 4. Invoke decoupled PaymentGatewayAdapter (StubPaymentAdapter now; Paymob/Fawry/Kashier later)
  const adapter = getPaymentGatewayAdapter();
  const paymentResult = await adapter.initiatePayment({
    orderId: order.id,
    orderNumber: order.order_number,
    amountEgp: Number(order.total_egp),
    method: paymentMethod,
    customerEmail: profile.email,
    customerPhone: delivery.phone,
    walletLast4: paymentWalletLast4 || undefined,
    cardLast4: cardLast4 || undefined,
    cardBrand: cardBrand || undefined,
  });

  await supabase.rpc("attach_payment_reference", {
    p_order_id: order.id,
    p_payment_reference: paymentResult.paymentReference,
  });

  return {
    ok: true,
    orderId: order.id,
    orderNumber: order.order_number,
    paymentReference: paymentResult.paymentReference,
    instructions: paymentResult.instructions,
  };
}
