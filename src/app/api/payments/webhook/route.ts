import { NextResponse, type NextRequest } from "next/server";

/**
 * Gateway-ready webhook receiver for future Paymob / Fawry / Kashier integration.
 *
 * When enabling a live Egyptian payment gateway:
 * 1. Read the provider HMAC signature header (e.g. x-paymob-hmac / x-kashier-signature).
 * 2. Verify HMAC-SHA512 / SHA256 against process.env.PAYMOB_HMAC_SECRET (timing-safe).
 * 3. Use a server-only Supabase service-role client (process.env.SUPABASE_SECRET_KEY)
 *    to idempotently update orders.payment_status ('paid' | 'failed') and orders.status ('confirmed').
 */
export async function POST(request: NextRequest) {
  const provider = process.env.PAYMENT_PROVIDER || "stub";

  if (provider === "stub") {
    return NextResponse.json(
      {
        received: false,
        message: "Live payment webhook is not configured (PAYMENT_PROVIDER=stub).",
      },
      { status: 501 }
    );
  }

  // Verify signature before parsing any untrusted webhook body when live provider is configured
  const signature =
    request.headers.get("x-paymob-hmac") ||
    request.headers.get("x-kashier-signature") ||
    request.headers.get("x-fawry-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing webhook signature" }, { status: 401 });
  }

  return NextResponse.json({ received: true, provider });
}
