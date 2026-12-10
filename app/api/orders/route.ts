// app/api/orders/route.ts
// This API route handles order creation and retrieval. The POST endpoint
// validates incoming order data, performs server-side price and inventory
// validation, deducts stock from variants and SKUs, applies wallet credits,
// and sends notification emails and Telegram alerts. The GET endpoint returns
// all orders for administrative use. The route also includes a transaction
// to ensure inventory and wallet updates are atomic.

import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { OrderSchema } from "@/lib/validations";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { sendCustomerOrderEmail, sendAdminTelegramAlert } from "@/lib/notifications";
import { handleApiError } from "@/lib/error-handler";
import { validateAndCalculateOrder } from "@/lib/orderValidation";
import { buildOrderItemRecords, buildPaymentRecord, extractPaymentMethodName } from "@/lib/orderRecords";
import type { Prisma } from "@prisma/client";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import type { ProductSKU, Variant } from "@/types/ecommerce";

export const dynamic = "force-dynamic";

// GET handler: returns all orders, sorted by date descending. Admin only.
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const orders = await prisma.order.findMany({
      orderBy: { date: "desc" },
    });
    return NextResponse.json(orders);
  } catch (error) {
    return handleApiError(error, "Fetch Orders");
  }
}

// POST handler: creates a new order after thorough validation, price calculation,
// inventory deduction, and wallet adjustment. All operations are wrapped in a
// transaction to maintain consistency.
export async function POST(request: NextRequest) {
  try {
    const limited = rateLimitResponse(await rateLimit(request, "checkout"));
    if (limited) return limited;

    const body = await request.json();

    // Validate the incoming payload against the Zod schema.
    const validData = OrderSchema.parse(body);
    const cleanEmail = validData.email.trim().toLowerCase();

    // Parse the item list from the raw items string if orderItems is not provided.
    let rawClientItems = body.orderItems;
    if (!Array.isArray(rawClientItems) || rawClientItems.length === 0) {
      const itemsOnlyStr = validData.items.split("[")[0].trim();
      const rawItemList = itemsOnlyStr.split(/,\s*(?![^(]*\))/);
      rawClientItems = rawItemList.map((str: string) => {
        const qtyMatch = str.match(/[×x*]\s*(\d+)/i);
        return {
          id: 1, // Fallback ID; will be replaced by actual product lookup
          quantity: qtyMatch ? parseInt(qtyMatch[1], 10) : 1,
        };
      });
    }

    // Server-side validation: calculate the final total, discounts, shipping,
    // taxes, and wallet deduction. Also verify inventory availability.
    const validationResult = await validateAndCalculateOrder({
      items: rawClientItems,
      couponCode: body.couponCode,
      regionId: body.regionId,
      walletCreditsUsed: Number(body.walletCreditsUsed || 0),
      userEmail: cleanEmail,
    });

    if (!validationResult.isValid) {
      return NextResponse.json({ error: validationResult.errorMessage }, { status: 400 });
    }

    // Generate unique order ID
    const uniqueId = `MS-${Date.now().toString().slice(-5)}-${Math.floor(100 + Math.random() * 900)}`;

    // Execute atomic order persistence, inventory decrement, and wallet adjustment
    const newOrder = await prisma.$transaction(async (tx) => {
      // 1. Create order record inside the transaction boundary
      const createdOrder = await tx.order.create({
        data: {
          id: uniqueId,
          patronName: validData.patronName,
          email: cleanEmail,
          phone: validData.phone,
          address: validData.address,
          city: validData.city,
          postcode: validData.postcode,
          total: validationResult.verifiedTotal,
          items: validData.items,
          orderItems: validationResult.verifiedItemsList as unknown as Prisma.InputJsonValue,
          couponCode: validationResult.appliedCoupon?.code || null,
          discountAmount: validationResult.discountAmount,
          shippingCost: validationResult.shippingCost,
          taxCost: validationResult.taxCost,
          status: "Ordered",
        },
      });

      // 1b. Persist the normalized line-item and payment ledger rows
      await tx.orderItem.createMany({
        data: buildOrderItemRecords(createdOrder.id, validationResult.verifiedItemsList),
      });
      await tx.payment.create({
        data: buildPaymentRecord({
          orderId: createdOrder.id,
          method: extractPaymentMethodName(validData.items),
          amount: validationResult.verifiedTotal,
          walletApplied: validationResult.walletDeduction,
        }),
      });

      // 2. Deduct patron wallet balance if store credits were utilized
      if (validationResult.walletDeduction > 0) {
        const user = await tx.user.findFirst({
          where: { email: { equals: cleanEmail, mode: "insensitive" } },
        });
        if (user) {
          await tx.user.update({
            where: { id: user.id },
            data: { balance: { decrement: validationResult.walletDeduction } },
          });
        }
      }

      // 3. Decrement inventory for variants and SKUs (skip free gift allocations)
      for (const item of validationResult.verifiedItemsList) {
        if (item.isFreeGift) continue;

        const targetProduct = await tx.product.findUnique({ where: { id: item.id } });
        if (!targetProduct) continue;

        let updatedVariants: Prisma.InputJsonValue | undefined = undefined;
        let updatedSkus: Prisma.InputJsonValue | undefined = undefined;
        let hasChanges = false;

        const targetColor = (item.color || "default").trim().toLowerCase();
        const targetSize = (item.size || "standard").trim().toLowerCase();

        // Decrement SKU Matrix stock if present
        if (targetProduct.skus) {
          const skus: ProductSKU[] =
            typeof targetProduct.skus === "string"
              ? JSON.parse(targetProduct.skus)
              : (targetProduct.skus as unknown as ProductSKU[]);

          if (Array.isArray(skus)) {
            let skuChanged = false;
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
                skuChanged = true;
                const curStock = typeof skuItem.stock === "number" ? skuItem.stock : 35;
                return { ...skuItem, stock: Math.max(0, curStock - item.quantity) };
              }
              return skuItem;
            });

            if (skuChanged) {
              hasChanges = true;
              updatedSkus = mappedSkus as unknown as Prisma.InputJsonValue;
            }
          }
        }

        // Decrement standard variant stock if present
        if (targetProduct.variants) {
          const variants: Variant[] =
            typeof targetProduct.variants === "string"
              ? JSON.parse(targetProduct.variants)
              : (targetProduct.variants as unknown as Variant[]);

          if (Array.isArray(variants)) {
            let variantChanged = false;
            const mappedVariants = variants.map((v: Variant) => {
              const vColor = (v.color || "default").trim().toLowerCase();
              if (vColor === targetColor || vColor === "default") {
                variantChanged = true;
                const curStock = typeof v.stock === "number" ? v.stock : 35;
                return { ...v, stock: Math.max(0, curStock - item.quantity) };
              }
              return v;
            });

            if (variantChanged) {
              hasChanges = true;
              updatedVariants = mappedVariants as unknown as Prisma.InputJsonValue;
            }
          }
        }

        if (hasChanges) {
          const dataToUpdate: Prisma.ProductUpdateInput = {};
          if (updatedVariants !== undefined) dataToUpdate.variants = updatedVariants;
          if (updatedSkus !== undefined) dataToUpdate.skus = updatedSkus;

          await tx.product.update({
            where: { id: item.id },
            data: dataToUpdate,
          });
        }
      }

      return createdOrder;
    }, {
      maxWait: 15000,
      timeout: 30000,
    });

    // Revalidate product cache to reflect the updated inventory on the frontend.
    try {
      const { revalidateTag } = await import("next/cache");
      revalidateTag("products");
      for (const item of validationResult.verifiedItemsList) {
        revalidateTag(`product-${item.id}`);
      }
    } catch {}

    // Send confirmation emails and admin alerts.
    await sendCustomerOrderEmail(newOrder);
    await sendAdminTelegramAlert(newOrder);

    return NextResponse.json(newOrder);
  } catch (error) {
    return handleApiError(error, "Create Order");
  }
}
