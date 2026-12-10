// lib/orderRecords.ts
// Pure helpers that convert invoice snapshots (validated order items and
// payment metadata) into normalized OrderItem and Payment ledger records.
// Orders keep their legacy `items` text + `orderItems` JSONB columns while
// these tables provide a queryable, relational trail for reporting.

import type { Prisma } from "@prisma/client";

export interface OrderLineInput {
  id: number;
  title: string;
  color: string;
  size: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  image?: string | null;
  sku?: string | null;
  isFreeGift?: boolean;
}

export interface PaymentRecordInput {
  orderId: string;
  method: string;
  provider?: string | null;
  status?: string;
  amount: number;
  stripeSessionId?: string | null;
  walletApplied?: number;
  paidAt?: Date | null;
}

export function buildOrderItemRecords(
  orderId: string,
  items: OrderLineInput[]
): Prisma.OrderItemCreateManyInput[] {
  return items.map((item) => ({
    orderId,
    productId: item.id,
    title: item.title,
    color: item.color || "Default",
    size: item.size || "Standard",
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    totalPrice: item.totalPrice,
    image: item.image ?? null,
    sku: item.sku ?? null,
    isFreeGift: Boolean(item.isFreeGift),
  }));
}

export function buildPaymentRecord(input: PaymentRecordInput): Prisma.PaymentCreateManyInput {
  return {
    orderId: input.orderId,
    method: input.method || "Standard Checkout",
    provider: input.provider || "Manual",
    status: input.status || "Ordered",
    amount: input.amount,
    currency: "usd",
    stripeSessionId: input.stripeSessionId ?? null,
    walletApplied: input.walletApplied || 0,
    paidAt: input.paidAt ?? null,
  };
}

export function extractPaymentMethodName(itemsString: string): string {
  const payMatch = itemsString.match(/\[Payment:\s*([^\]]+)\]/i);
  return payMatch ? payMatch[1].split("|")[0].trim() : "Standard Checkout";
}
