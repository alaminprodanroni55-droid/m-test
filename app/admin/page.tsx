// app/admin/page.tsx
// This server component serves as the entry point for the administrative dashboard.
// It fetches orders and patron data from the database on the server side and passes
// them as props to the client-side AdminDashboardClient component. This approach
// enables server-side data fetching with minimal client-side overhead.
// The page uses "force-dynamic" to ensure fresh data is always loaded.

export const dynamic = "force-dynamic";

import "react";
import AdminDashboardClient from "./AdminDashboardClient";
import type { AdminOrder, PatronWallet } from "@/types/admin";
import { prisma } from "@/lib/prisma";
import type { Order as PrismaOrder, User as PrismaUser } from "@prisma/client";

export default async function AdminPage() {
  let dbOrdersMapped: AdminOrder[] = [];
  let dbPatronsMapped: PatronWallet[] = [];

  try {
    // Fetch all orders from the database, ordered by date descending.
    const dbOrders: PrismaOrder[] = await prisma.order.findMany({
      orderBy: { date: "desc" },
    });

    // Map Prisma order records to the AdminOrder type expected by the client.
    dbOrdersMapped = dbOrders.map((o: PrismaOrder) => ({
      id: o.id,
      patronName: o.patronName,
      email: o.email,
      phone: o.phone,
      address: o.address,
      city: o.city,
      postcode: o.postcode,
      date: o.date ? new Date(o.date).toISOString() : new Date().toISOString(),
      status: (o.status || "Ordered") as AdminOrder["status"],
      total: o.total,
      items: o.items,
      orderItems: o.orderItems ? (typeof o.orderItems === "string" ? JSON.parse(o.orderItems) : o.orderItems) : null,
      couponCode: o.couponCode || null,
      discountAmount: typeof o.discountAmount === "number" ? o.discountAmount : null,
      shippingCost: typeof o.shippingCost === "number" ? o.shippingCost : null,
      taxCost: typeof o.taxCost === "number" ? o.taxCost : null,
    }));

    // If there are no users in the database, seed a minimal set of default patrons.
    const count = await prisma.user.count();
    if (count === 0) {
      await prisma.user.createMany({
        data: [
          { name: "John Doe", email: "john.doe@maison.com", phone: "+1 (555) 019-2834", balance: 150.00, status: "Active" },
          { name: "Sarah Connor", email: "s.connor@maison.com", phone: "+1 (555) 011-9824", balance: 50.00, status: "Active" },
          { name: "Marcus Aurelius", email: "rome@maison.com", phone: "+1 (555) 014-9102", balance: 420.00, status: "Active" },
        ]
      });
    }

    // Fetch all patrons (users) from the database, ordered by join date.
    const dbPatrons: PrismaUser[] = await prisma.user.findMany({
      orderBy: { joinedDate: "asc" }
    });

    // Map Prisma user records to the PatronWallet type expected by the client.
    dbPatronsMapped = dbPatrons.map((p: PrismaUser) => ({
      id: p.id,
      name: p.name || "Patron",
      email: p.email || "",
      balance: p.balance,
      joinedDate: new Date(p.joinedDate).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric"
      }),
      status: (p.status || "Active") as PatronWallet["status"],
    }));

  } catch (error) {
    // If database fetching fails, log the error and proceed with empty arrays.
    // The client component will handle the empty state gracefully.
    console.error("Database fetch failed, falling back to empty data:", error);
  }

  // Pass the fetched data to the client component for rendering.
  return (
    <AdminDashboardClient 
      initialOrders={dbOrdersMapped}
      initialPatrons={dbPatronsMapped}
    />
  );
}
