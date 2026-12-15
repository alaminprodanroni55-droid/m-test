// app/account/page.tsx
//
// Server entry point for the account dashboard. Defines page metadata and
// pre-fetches the patron's profile, orders, addresses, and wallet balance
// so AccountClient can hydrate without a client-side waterfall. Auth and
// account mutations live in the client component.

import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import AccountClient from "./AccountClient";
import { getCachedStoreSettings } from "@/lib/cachedData";
import { formatLocalizedDate } from "@/lib/i18n-content";
import { cookies } from "next/headers";
import { isDemoAccountEmail } from "@/lib/demo-guard";
import type { Address } from "./tabs/AddressesTab";
import type { Order } from "./tabs/OrdersTab";
import type { WalletTx } from "./tabs/WalletTab";

// Account data is session-bound, so the page must not be statically cached.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";

  return {
    title: `My Account | ${brandName}`,
    description: `${brandName} private member directory — profile, orders, addresses, and wallet.`,
  };
}

export default async function AccountPage() {
  const session = await getServerSession(authOptions);

  let initialProfile = null;
  let initialBalance = 0;
  let initialAddresses: Address[] = [];
  let initialOrders: Order[] = [];
  let initialWalletTransactions: WalletTx[] = [];

  // Pre-fetch patron data server-side so the client renders with real values
  // on the first paint (no loading flash).
  if (session?.user?.email) {
    const cleanEmail = session.user.email.trim().toLowerCase();
    const cookieLang = (await cookies()).get("maison_language")?.value;

    try {
      const user = await prisma.user.findFirst({
        where: { email: cleanEmail },
        include: {
          addresses: { orderBy: { id: "desc" } },
          transactions: { orderBy: { createdAt: "desc" }, take: 20 },
        },
      });

      if (user) {
        const rawOrders = await prisma.order.findMany({
          where: { email: cleanEmail },
          orderBy: { date: "desc" },
        });

        initialProfile = {
          name: user.name || "Patron",
          email: user.email || cleanEmail,
          phone: user.phone || "",
          joined: formatLocalizedDate(user.joinedDate || Date.now(), cookieLang),
          image: user.image || "",
          demoProtected: isDemoAccountEmail(user.email),
        };

        initialBalance = user.balance || 0;
        // Prisma returns `type` as a plain string; narrow it to the
        // "Shipping" | "Billing" union the UI expects.
        initialAddresses = (user.addresses || []).map((addr) => ({
          id: addr.id,
          type: addr.type === "Billing" ? "Billing" : "Shipping",
          name: addr.name,
          street: addr.street,
          city: addr.city,
          postcode: addr.postcode,
          phone: addr.phone,
        }));
        initialOrders = rawOrders.map((o) => ({
          id: o.id,
          date: formatLocalizedDate(o.date, cookieLang),
          status: o.status || "Ordered",
          total: o.total,
          items: o.items,
          patronName: o.patronName,
          phone: o.phone,
          address: o.address,
          city: o.city,
          postcode: o.postcode,
        }));

        initialWalletTransactions = (user.transactions || []).map((tx) => ({
          id: tx.id,
          amount: tx.amount,
          type: tx.type,
          reason: tx.reason,
          orderId: tx.orderId,
          date: formatLocalizedDate(tx.createdAt, cookieLang),
        }));
      }
    } catch (e) {
      // Non-fatal: AccountClient will retry the fetch on the client side.
      console.warn("[AccountPage] Server-side hydration fallback notice:", e);
    }
  }

  return (
    <AccountClient
      initialProfile={initialProfile}
      initialBalance={initialBalance}
      initialAddresses={initialAddresses}
      initialOrders={initialOrders}
      initialWalletTransactions={initialWalletTransactions}
    />
  );
}
