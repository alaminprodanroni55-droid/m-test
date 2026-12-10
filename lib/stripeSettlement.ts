// lib/stripeSettlement.ts
import type Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { sendCustomerOrderEmail, sendAdminTelegramAlert } from "@/lib/notifications";
import type { ProductSKU, Variant } from "@/types/ecommerce";
import type { Prisma } from "@prisma/client";
import { revalidateTag } from "next/cache";
import { buildOrderItemRecords, buildPaymentRecord } from "@/lib/orderRecords";

interface StripeOrderItemSnapshot {
  id: number;
  title: string;
  color: string;
  size: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  image: string;
  sku: string | null;
  isFreeGift?: boolean;
}

export async function settleStripeOrder(session: Stripe.Checkout.Session) {
  // Allow settlement if payment is marked paid or checkout session is complete
  const isPaymentValid = session.payment_status === "paid" || session.status === "complete";
  if (!isPaymentValid || !session.metadata) {
    console.warn(`[StripeSettlement] Session ${session.id} not eligible for settlement: status=${session.status}, payment_status=${session.payment_status}`);
    return null;
  }

  const sessionId = session.id;
  const meta = session.metadata;

  // 1. Initial Idempotency check to prevent duplicate order generation
  const existingOrder = await prisma.order.findFirst({
    where: {
      items: { contains: sessionId },
    },
  });

  if (existingOrder) {
    return existingOrder;
  }

  const storeSetting = await prisma.storeSetting.findUnique({
    where: { id: "store-config-default" },
  });
  const storeName = storeSetting?.storeName || "Maison";
  const uniqueOrderId = `MS-${Date.now().toString().slice(-5)}-${Math.floor(100 + Math.random() * 900)}`;

  let paymentLabel = "Stripe 256-Bit SSL Checkout";
  if (meta.paymentType === "AUTOMATED_BANK_EMI") {
    paymentLabel = `AUTOMATED BANK EMI | Bank: ${meta.emiBank || "Bank"} | Tenure: ${meta.emiTenure} Months | Settled via Stripe`;
  }

  const totalAmount = Number(meta.total) || (session.amount_total ? session.amount_total / 100 : 0);
  const walletDeducted = Number(meta.walletCreditsDeducted || 0);

  // Parse structured items preserved in metadata chunks
  const orderedItemsStructured: { id: number; q: number; c: string; s: string }[] = [];
  try {
    if (meta.compactItems) {
      const legacyItems = JSON.parse(meta.compactItems);
      if (Array.isArray(legacyItems)) {
        orderedItemsStructured.push(...legacyItems);
      }
    }

    Object.keys(meta).forEach((key) => {
      if (key.startsWith("items_")) {
        try {
          const chunk = JSON.parse(meta[key]);
          if (Array.isArray(chunk)) {
            orderedItemsStructured.push(...chunk);
          }
        } catch {}
      }
    });
  } catch (e) {
    console.warn("[StripeSettlement] Failed to parse items metadata:", e);
  }

  const affectedProductIds = new Set<number>();

  // 2. Atomic Database Transaction with generous timeouts for cross-continental database connections
  const newOrder = await prisma.$transaction(async (tx) => {
    // Secondary concurrency check inside atomic transaction boundary
    const doubleCheck = await tx.order.findFirst({
      where: { items: { contains: sessionId } },
    });
    if (doubleCheck) return doubleCheck;

    // A. Deduct user's store wallet balance if credits were applied
    if (walletDeducted > 0 && meta.email) {
      const user = await tx.user.findFirst({
        where: { email: { equals: meta.email.trim().toLowerCase(), mode: "insensitive" } },
      });
      if (user && user.balance > 0) {
        await tx.user.update({
          where: { id: user.id },
          data: { balance: { decrement: Math.min(user.balance, walletDeducted) } },
        });
      }
    }

    // Resolve accurate product titles, prices, and gift status for invoice snapshot
    const itemLines: string[] = [];
    const fullOrderItems: StripeOrderItemSnapshot[] = [];
    for (const item of orderedItemsStructured) {
      const isGift = Boolean((item as unknown as { g?: number }).g === 1 || item.c === "Gift Edition");

      const p = await tx.product.findUnique({
        where: { id: item.id },
        select: { title: true, price: true, image: true, sku: true },
      });
      const title = p?.title || `Item #${item.id}`;
      const unitPrice = isGift ? 0 : (p?.price || 0);

      itemLines.push(
        isGift
          ? `[FREE GIFT: ${title} × ${item.q}]`
          : `${title} (${item.c} · ${item.s}) × ${item.q}`
      );

      fullOrderItems.push({
        id: item.id,
        title,
        color: item.c,
        size: item.s,
        quantity: item.q,
        unitPrice,
        totalPrice: unitPrice * item.q,
        image: p?.image || "",
        sku: p?.sku || null,
        isFreeGift: isGift,
      });
    }

    const formattedItemsString = itemLines.length > 0
      ? itemLines.join(", ") + ` [Payment: ${paymentLabel} | SessionId: ${sessionId}]${walletDeducted > 0 ? ` [AdvancePaid: ${walletDeducted}]` : ""}`
      : `${storeName} Masterpiece Selection [Payment: ${paymentLabel} | SessionId: ${sessionId}]`;

    // B. Create the confirmed order record
    const created = await tx.order.create({
      data: {
        id: uniqueOrderId,
        patronName: meta.patronName || "Valued Customer",
        email: (meta.email || session.customer_email || "customer@example.com").trim().toLowerCase(),
        phone: meta.phone || "+1 000 000 0000",
        address: meta.address || "Standard Delivery Address",
        city: meta.city || "N/A",
        postcode: meta.postcode || "00000",
        total: totalAmount,
        items: formattedItemsString,
        orderItems: fullOrderItems as unknown as Prisma.InputJsonValue, // <-- হিস্টোরিকাল স্ন্যাপশট সেভ হলো
        couponCode: meta.couponCode || null,
        discountAmount: meta.discountAmount ? Number(meta.discountAmount) : 0,
        shippingCost: meta.shippingCost ? Number(meta.shippingCost) : 0,
        taxCost: meta.taxCost ? Number(meta.taxCost) : 0,
        status: "Ordered",
      },
    });

    // C. Persist the normalized line-item and payment ledger rows
    await tx.orderItem.createMany({
      data: buildOrderItemRecords(created.id, fullOrderItems),
    });
    await tx.payment.create({
      data: buildPaymentRecord({
        orderId: created.id,
        method: paymentLabel,
        provider: "Stripe",
        status: "Paid",
        amount: totalAmount,
        stripeSessionId: sessionId,
        walletApplied: walletDeducted,
        paidAt: new Date(),
      }),
    });

    // C. Decrement accurate inventory stock directly using Product IDs
    for (const item of orderedItemsStructured) {
      const targetProduct = await tx.product.findUnique({ where: { id: item.id } });
      if (!targetProduct) continue;

      let updatedVariants: Prisma.InputJsonValue | undefined = undefined;
      let updatedSkus: Prisma.InputJsonValue | undefined = undefined;
      let hasChanges = false;

      const targetColor = (item.c || "default").trim().toLowerCase();
      const targetSize = (item.s || "standard").trim().toLowerCase();

      // Decrement SKU Matrix stock
      if (targetProduct.skus) {
        const skus: ProductSKU[] = typeof targetProduct.skus === "string"
          ? JSON.parse(targetProduct.skus)
          : (targetProduct.skus as unknown as ProductSKU[]);

        if (Array.isArray(skus)) {
          let skuUpdated = false;
          const mappedSkus = skus.map((skuItem: ProductSKU) => {
            const skuColor = (skuItem.color || "default").trim().toLowerCase();
            const matchesColor = skuColor === "default" || skuColor === targetColor;

            const matchesSpecs = skuItem.specs
              ? Object.values(skuItem.specs).some((val: string) => {
                  const sVal = String(val).trim().toLowerCase();
                  return targetSize.includes(sVal) || sVal === targetSize;
                })
              : true;

            if (matchesColor && matchesSpecs) {
              skuUpdated = true;
              const currentStock = typeof skuItem.stock === "number" ? skuItem.stock : 35;
              return { ...skuItem, stock: Math.max(0, currentStock - item.q) };
            }
            return skuItem;
          });

          if (skuUpdated) {
            updatedSkus = mappedSkus as unknown as Prisma.InputJsonValue;
            hasChanges = true;
          }
        }
      }

      // Decrement Variant stock
      if (targetProduct.variants) {
        const variants: Variant[] = typeof targetProduct.variants === "string"
          ? JSON.parse(targetProduct.variants)
          : (targetProduct.variants as unknown as Variant[]);

        if (Array.isArray(variants)) {
          let variantUpdated = false;
          const mappedVariants = variants.map((v: Variant) => {
            const vColor = (v.color || "default").trim().toLowerCase();
            if (vColor === targetColor || vColor === "default") {
              variantUpdated = true;
              const currentStock = typeof v.stock === "number" ? v.stock : 35;
              return { ...v, stock: Math.max(0, currentStock - item.q) };
            }
            return v;
          });

          if (variantUpdated) {
            updatedVariants = mappedVariants as unknown as Prisma.InputJsonValue;
            hasChanges = true;
          }
        }
      }

      if (hasChanges) {
        const dataToUpdate: Prisma.ProductUpdateInput = {};
        if (updatedVariants !== undefined) dataToUpdate.variants = updatedVariants;
        if (updatedSkus !== undefined) dataToUpdate.skus = updatedSkus;

        await tx.product.update({
          where: { id: targetProduct.id },
          data: dataToUpdate,
        });

        affectedProductIds.add(targetProduct.id);
      }
    }

    return created;
  }, {
    maxWait: 15000, // Maximum wait time to acquire connection
    timeout: 30000  // Maximum execution time for cross-region latency
  });

  // 3. Purge cache tags immediately
  try {
    revalidateTag("products");
    affectedProductIds.forEach((productId) => {
      revalidateTag(`product-${productId}`);
    });
  } catch (cacheErr) {
    console.warn("[StripeSettlement] Cache revalidation notice:", cacheErr);
  }

  // 4. Dispatch Email and Telegram Notifications
  if (newOrder) {
    try {
      await Promise.allSettled([
        sendCustomerOrderEmail(newOrder),
        sendAdminTelegramAlert(newOrder),
      ]);
    } catch (notifyErr) {
      console.error("[StripeSettlement] Notification dispatch error:", notifyErr);
    }
  }

  return newOrder;
}
