// app/checkout/checkout/types.ts
// Shared contracts for the checkout flow: saved patron addresses, the
// client-side order snapshot built before submission, and the cardless
// split math consumed by the BNPL panel and WhatsApp builder.

import type { CartItem, Product } from "@/types/ecommerce";

export type BnplCartItem = CartItem & { product?: BnplCartProduct };

export interface BnplCartProduct {
  id: number;
  bnplConfig?: unknown;
}

export interface PatronAddress {
  id?: string;
  type?: "Shipping" | "Billing" | string;
  name?: string;
  street?: string;
  city?: string;
  postcode?: string;
  phone?: string;
}

export interface PlacedOrderSummary {
  orderId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: string;
  city: string;
  postcode: string;
  paymentMethod: string;
  isCardlessEmi: boolean;
  paymentExtraInfo?: string;
  items: {
    id: number;
    title: string;
    variant: string;
    size: string;
    quantity: number;
    price: number;
    image: string;
    productUrl?: string;
  }[];
  subtotal: number;
  taxCost: number;
  shippingCost: number;
  discount: number;
  totalAmount: number;
  currency: string;
  emiTenure: number;
  monthlyInstallment: string;
}

export interface FreeGiftItem {
  product: Product;
  id: number;
  title: string;
  image: string;
  price: number;
  originalPrice: number;
}

export interface CardlessSplitMath {
  isKlarna: boolean;
  totalInstallmentsCount: number;
  eligibleAmount: number;
  ineligibleAmount: number;
  isMixed: boolean;
  eligiblePerInstallment: number;
  remainingInstallmentsCount: number;
  totalFutureDeferredAmount: number;
  downPaymentToday: number;
  getFutureDueDate: (termIndex: number) => string;
}
