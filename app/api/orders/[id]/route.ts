// app/api/orders/[id]/route.ts
// This API endpoint handles individual order updates and deletions. It provides
// PATCH and DELETE methods restricted to admin users. The PATCH handler supports
// updating order status and details, and automatically applies cashback rewards
// when an order is marked as delivered, or issues a refund to the user's wallet
// when an order is cancelled or refunded. Email notifications are sent for
// status changes.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendOrderStatusUpdateEmail } from "@/lib/notifications";
import { handleApiError } from "@/lib/error-handler";
import { calcCashbackAmount, normalizeCashbackEmail, parseStatsConfig } from "@/lib/cashback";

export const dynamic = "force-dynamic";

// Partial-update envelope for an order. All columns are non-nullable strings,
// so updates accept plain strings (optionally empty) only.
const OrderUpdateSchema = z.object({
  status: z.string().min(1).max(80).optional(),
  patronName: z.string().min(1).max(200).optional(),
  email: z.string().max(200).email("Invalid email address.").optional(),
  phone: z.string().max(50).optional(),
  address: z.string().max(500).optional(),
  city: z.string().max(120).optional(),
  postcode: z.string().max(40).optional(),
  items: z.string().optional(),
});

// PATCH handler: updates an order's status or details. Admin only.
// When status changes to "Delivered", it credits cashback to the user's wallet
// based on the store configuration. When status changes to "Cancelled" or
// "Refunded", it refunds the full order amount to the user's wallet.
export async function PATCH(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { status, patronName, email, phone, address, city, postcode, items } =
      OrderUpdateSchema.parse(await request.json());

    // Retrieve the existing order to compare status changes.
    const previousOrder = await prisma.order.findUnique({
      where: { id: params.id },
    });

    if (!previousOrder) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Apply the updates to the order record.
    const updatedOrder = await prisma.order.update({
      where: { id: params.id },
      data: {
        ...(status && { status }),
        ...(patronName && { patronName }),
        ...(email && { email }),
        ...(phone !== undefined && { phone }),
        ...(address !== undefined && { address }),
        ...(city !== undefined && { city }),
        ...(postcode !== undefined && { postcode }),
        ...(items !== undefined && { items }),
      },
    });

    // Cashback reward: credit the user's wallet when an order is marked as delivered.
    if (
      status === "Delivered" &&
      previousOrder.status !== "Delivered" &&
      updatedOrder.email
    ) {
      // Read the store configuration to determine the cashback policy
      // (percentage + wallet enabled flag; safe defaults on parse failure).
      let cashbackPercent = 5;
      let isWalletActive = true;
      try {
        const setting = await prisma.storeSetting.findUnique({ where: { id: "store-config-default" } });
        if (setting?.statsConfig) {
          const policy = parseStatsConfig(setting.statsConfig);
          isWalletActive = policy.walletEnabled;
          cashbackPercent = policy.cashbackPercent;
        }
      } catch (e) {
        console.warn("[Order Update] Failed to parse statsConfig for cashback:", e);
      }

      // Apply the cashback if the wallet is active and the percentage is positive.
      if (isWalletActive && cashbackPercent > 0) {
        const cashbackAmount = calcCashbackAmount(updatedOrder.total, cashbackPercent);
        if (cashbackAmount > 0) {
          try {
            const cleanEmail = normalizeCashbackEmail(updatedOrder.email);
            const user = await prisma.user.findFirst({
              where: { email: { equals: cleanEmail || "", mode: "insensitive" } },
            });

            if (user) {
              await prisma.user.update({
                where: { id: user.id },
                data: { balance: { increment: cashbackAmount } },
              });
              await prisma.walletTransaction.create({
                data: {
                  userId: user.id,
                  amount: cashbackAmount,
                  type: "CREDIT",
                  reason: `Cashback for order #${updatedOrder.id}`,
                  orderId: updatedOrder.id,
                },
              });
            }
          } catch (e) {
            console.error("[Order Update] Failed to increment user cashback balance:", e);
          }
        }
      }
    }

    // Refund: credit the full order amount to the user's wallet when cancelled or refunded.
    if (
      (status === "Cancelled" || status === "Refunded") &&
      previousOrder.status !== "Cancelled" &&
      previousOrder.status !== "Refunded" &&
      updatedOrder.email
    ) {
      const refundAmount = updatedOrder.total;

      if (refundAmount > 0) {
        try {
          const cleanEmail = updatedOrder.email.trim().toLowerCase();
          const user = await prisma.user.findFirst({
            where: { email: { equals: cleanEmail, mode: "insensitive" } },
          });

          if (user) {
            await prisma.user.update({
              where: { id: user.id },
              data: { balance: { increment: refundAmount } },
            });
            await prisma.walletTransaction.create({
              data: {
                userId: user.id,
                amount: refundAmount,
                type: "CREDIT",
                reason: `Refund for order #${updatedOrder.id}`,
                orderId: updatedOrder.id,
              },
            });
          }
        } catch (e) {
          console.error("[Order Update] Failed to refund balance to user wallet:", e);
        }
      }
    }

    // Send an email notification to the customer about the status change.
    if (status && updatedOrder.email) {
      await sendOrderStatusUpdateEmail(
        updatedOrder.email,
        updatedOrder.patronName,
        updatedOrder.id,
        updatedOrder.status
      );
    }

    return NextResponse.json(updatedOrder);
  } catch (error) {
    return handleApiError(error, "Update Order");
  }
}

// DELETE handler: permanently removes an order from the database. Admin only.
export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await prisma.order.delete({
      where: { id: params.id },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete Order");
  }
}
