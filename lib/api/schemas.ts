// lib/api/schemas.ts
// Shared request/response contracts for the storefront API. Response schemas
// are the single source of truth for `apiFetch` validation; request types are
// enforced at call sites with `satisfies` and reused server-side via the
// existing schemas in `lib/validations.ts`.

import { z } from "zod";
import type { ContactSchema, OrderSchema } from "@/lib/validations";

export type ContactInput = z.infer<typeof ContactSchema>;
export type OrderInput = z.infer<typeof OrderSchema>;

export interface OrderRequest extends OrderInput {
  orderItems?: unknown;
  couponCode?: string | null;
  regionId?: string | null;
  walletCreditsUsed?: number;
}

export interface CheckoutRequest {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postcode: string;
  total: number;
  currencySymbol: string;
  items: string;
  orderItems?: unknown;
  couponCode?: string | null;
  regionId?: string | null;
  walletCreditsUsed?: number;
  isEmi?: boolean;
  emiBank?: string | null;
  emiTenure?: number;
  monthlyAmount?: string;
}

export interface CouponValidateRequest {
  code: string;
  email: string;
  subtotal: number;
}

export interface NewsletterRequest {
  email: string;
}

export interface WaitlistRequest {
  productId: string | number;
  email: string;
  variant?: string;
  size?: string | null;
}

export interface ReviewSubmitRequest {
  productId: number;
  author: string;
  avatar?: string | null;
  rating: number;
  title: string;
  content: string;
  images?: string[] | null;
  videos?: string[] | null;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

// ---- response schemas ----

export const CouponValidationResponseSchema = z.object({
  valid: z.literal(true),
  code: z.string(),
  discountType: z.string(),
  value: z.number(),
  discountAmount: z.number(),
  label: z.string(),
});
export type CouponValidationResponse = z.infer<typeof CouponValidationResponseSchema>;

export const CheckoutSessionResponseSchema = z.union([
  z.object({ isDemo: z.literal(true), message: z.string().optional() }),
  z.object({ isDemo: z.literal(false), url: z.string() }),
]);
export type CheckoutSessionResponse = z.infer<typeof CheckoutSessionResponseSchema>;

export const NewsletterResponseSchema = z.object({
  success: z.literal(true),
  subscriber: z.record(z.string(), z.unknown()),
  // Null when the admin disabled the voucher grant — the subscription
  // still succeeds, just without a promo code.
  promoCode: z.string().nullable(),
  discountPercent: z.string().nullable(),
});
export type NewsletterResponse = z.infer<typeof NewsletterResponseSchema>;

export const WaitlistResponseSchema = z.object({
  success: z.literal(true),
  data: z.record(z.string(), z.unknown()),
});
export type WaitlistResponse = z.infer<typeof WaitlistResponseSchema>;

export const RegisterResponseSchema = z.object({
  success: z.literal(true),
  message: z.string(),
  userId: z.string(),
});
export type RegisterResponse = z.infer<typeof RegisterResponseSchema>;

export const PasswordResetResponseSchema = z.object({
  success: z.literal(true),
  message: z.string(),
});
export type PasswordResetResponse = z.infer<typeof PasswordResetResponseSchema>;

export const ReviewCreatedResponseSchema = z.object({
  id: z.string(),
  author: z.string(),
  avatar: z.string().nullable().optional(),
  rating: z.number(),
  date: z.string(),
  title: z.string(),
  content: z.string(),
  verified: z.boolean(),
  helpfulCount: z.number(),
  images: z.array(z.string()).nullable().optional(),
  videos: z.array(z.string()).nullable().optional(),
  response: z.string().nullable().optional(),
  status: z.string().optional(),
});
export type ReviewCreatedResponse = z.infer<typeof ReviewCreatedResponseSchema>;

export const OrderCreatedResponseSchema = z.record(z.string(), z.unknown());
export type OrderCreatedResponse = z.infer<typeof OrderCreatedResponseSchema>;

export const ContactCreatedResponseSchema = z.record(z.string(), z.unknown());
export type ContactCreatedResponse = z.infer<typeof ContactCreatedResponseSchema>;
