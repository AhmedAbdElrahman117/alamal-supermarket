import { StubPaymentAdapter } from "./stub-adapter";
import type { PaymentGatewayAdapter } from "./types";

let activeAdapter: PaymentGatewayAdapter | null = null;

/**
 * Returns the configured PaymentGatewayAdapter.
 * Future live integration: switch on process.env.PAYMENT_PROVIDER ("paymob" | "fawry" | "kashier").
 */
export function getPaymentGatewayAdapter(): PaymentGatewayAdapter {
  if (!activeAdapter) {
    activeAdapter = new StubPaymentAdapter();
  }
  return activeAdapter;
}

export * from "./types";
export * from "./validators";
