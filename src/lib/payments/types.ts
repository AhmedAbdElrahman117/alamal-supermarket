export type EgyptianPaymentMethod =
  | "vodafone_cash"
  | "orange_cash"
  | "e_and_money"
  | "credit_debit_card";

export type CardBrand = "visa" | "mastercard" | "meeza";

export type PaymentStatus = "unpaid" | "pending_gateway" | "paid" | "failed" | "refunded";

export interface PaymentInitiationInput {
  orderId: string;
  orderNumber: string;
  amountEgp: number;
  method: EgyptianPaymentMethod;
  customerEmail: string;
  customerPhone: string;
  walletLast4?: string;
  cardLast4?: string;
  cardBrand?: CardBrand;
}

export interface PaymentInitiationResult {
  status: "pending_gateway" | "redirect_required" | "paid" | "failed";
  paymentReference: string;
  redirectUrl?: string;
  instructions?: string;
}

export interface PaymentVerificationResult {
  status: "paid" | "pending_gateway" | "failed";
  paymentReference: string;
}

/**
 * Decoupled payment gateway contract.
 * Swap StubPaymentAdapter with PaymobAdapter / FawryAdapter / KashierAdapter later
 * with zero changes to Checkout UI components.
 */
export interface PaymentGatewayAdapter {
  readonly providerName: string;
  initiatePayment(input: PaymentInitiationInput): Promise<PaymentInitiationResult>;
  verifyPayment(paymentReference: string): Promise<PaymentVerificationResult>;
}
