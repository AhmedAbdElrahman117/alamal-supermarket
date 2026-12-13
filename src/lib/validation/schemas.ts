import { z } from "zod";
import { isValidEgyptianMobile, normalizeEgyptianPhone } from "@/lib/payments/validators";

export const egyptianPhoneSchema = z
  .string()
  .trim()
  .transform(normalizeEgyptianPhone)
  .refine(isValidEgyptianMobile, {
    message: "Please enter a valid 11-digit Egyptian mobile number (010/011/012/015).",
  });

export const completeProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(100),
  phone: egyptianPhoneSchema,
});

export const deliveryAddressSchema = z.object({
  governorate: z.string().trim().min(2, "Please select a governorate.").max(80),
  city: z.string().trim().min(2, "Please enter your city or district.").max(100),
  addressText: z.string().trim().min(5, "Please enter your street, building, and apartment.").max(500),
  phone: egyptianPhoneSchema,
  notes: z.string().trim().max(300).optional().default(""),
});

export const checkoutItemSchema = z.object({
  product_id: z.string().uuid(),
  quantity: z.number().int().min(1).max(99),
});

export const createOrderInputSchema = z.object({
  items: z.array(checkoutItemSchema).min(1).max(100),
  paymentMethod: z.enum(["vodafone_cash", "orange_cash", "e_and_money", "credit_debit_card"]),
  paymentWalletLast4: z
    .string()
    .regex(/^\d{4}$/)
    .optional()
    .nullable(),
  cardLast4: z
    .string()
    .regex(/^\d{4}$/)
    .optional()
    .nullable(),
  cardBrand: z.enum(["visa", "mastercard", "meeza"]).optional().nullable(),
  delivery: deliveryAddressSchema,
});

export const reviewInputSchema = z.object({
  productId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().default(""),
});
