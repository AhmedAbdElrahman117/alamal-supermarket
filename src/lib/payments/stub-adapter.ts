import type {
  PaymentGatewayAdapter,
  PaymentInitiationInput,
  PaymentInitiationResult,
  PaymentVerificationResult,
} from "./types";

/**
 * Safe mock/stub payment adapter active until a live Egyptian gateway
 * (Paymob / Fawry / Kashier) is connected via PAYMENT_PROVIDER env var.
 */
export class StubPaymentAdapter implements PaymentGatewayAdapter {
  public readonly providerName = "stub_gateway";

  async initiatePayment(input: PaymentInitiationInput): Promise<PaymentInitiationResult> {
    const suffix = input.orderId.replace(/-/g, "").slice(0, 8).toUpperCase();
    const paymentReference = `STUB-${input.orderNumber}-${suffix}`;

    const instructions =
      input.method === "credit_debit_card"
        ? "Order recorded in pending gateway mode. Card authorization will execute once the live Paymob/Kashier gateway is enabled."
        : "Order recorded in pending gateway mode. Wallet OTP push confirmation will execute once the live Egyptian wallet gateway is enabled.";

    return {
      status: "pending_gateway",
      paymentReference,
      instructions,
    };
  }

  async verifyPayment(paymentReference: string): Promise<PaymentVerificationResult> {
    return {
      status: "pending_gateway",
      paymentReference,
    };
  }
}
