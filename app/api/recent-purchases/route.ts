// app/api/recent-purchases/route.ts
// This API endpoint provides a list of the most recent orders for displaying
// social proof or recent activity on the storefront. It returns the 10 most
// recent orders with limited fields (patron name, city, items, and date) to
// avoid exposing sensitive order details. This endpoint is publicly accessible
// and does not require authentication.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Fetch the 10 most recent orders, ordered by date descending.
    // Only select non-sensitive fields for public display.
    const recentOrders = await prisma.order.findMany({
      take: 10,
      orderBy: { date: "desc" },
      select: {
        id: true,
        patronName: true,
        city: true,
        items: true,
        date: true,
      },
    });

    return NextResponse.json(recentOrders);
  } catch (error) {
    // Log the error but return an empty array to avoid exposing internal errors.
    console.error("[Recent Purchases API] Error fetching recent orders:", error);
    return NextResponse.json([]);
  }
}
