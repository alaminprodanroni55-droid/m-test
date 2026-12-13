// components/admin/OverviewTab.tsx
// This component serves as the master enterprise command center for the admin dashboard.
// It displays key performance metrics (total products, active orders, patron count, wallet credits),
// provides a time‑range filter for financial and fulfillment analytics, renders revenue charts and
// category demand breakdowns, shows the five most recent orders with quick invoice access,
// alerts for low‑stock items, and includes a quick demo content seeder utility.

"use client";

import { useState, useMemo } from "react";
import { ShoppingBag, TrendingUp, Users, Wallet, Calendar, Eye, Clock, CheckCircle2, Truck, XCircle, Package, Palette, Layers, Tag, Building2, Bell, Landmark, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useProducts } from "@/context/ProductsContext";
import type {LowStockItem,  PatronWallet, AdminOrder } from "@/types/admin";
import type { Product } from "@/types/ecommerce";
import { parseItemQuantity, resolveItemCategory } from "@/lib/order-items";

type TimeRangeOption = "today" | "yesterday" | "7days" | "30days" | "custom";

interface OverviewTabProps {
  activeOrders: number;
  handleEditClick: (product: Product) => void;
  handleImportDemoContent: () => void;
  isImporting: boolean;
  // null = status probe still running/failed; false = reseeding is disabled
  // server-side (production without ALLOW_DEMO_RESEED).
  seedEnabled?: boolean | null;
  lowStockItems: LowStockItem[];
  patrons: PatronWallet[];
  products: Product[];
  orders?: AdminOrder[];
  setSelectedOrderDetails?: (order: AdminOrder | null) => void;
}

export default function OverviewTab({
  activeOrders = 0,
  handleEditClick,
  handleImportDemoContent,
  isImporting,
  seedEnabled = null,
  lowStockItems = [],
  patrons = [],
  products = [],
  orders = [],
  setSelectedOrderDetails,
}: OverviewTabProps) {
  const { storeSettings } = useProducts();
  const currency = storeSettings?.currencySymbol || "$";

  // State for the time-range filter.
  const [timeRange, setTimeRange] = useState<TimeRangeOption>("7days");
  const [customStartDate, setCustomStartDate] = useState<string>(
    new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
  );
  const [customEndDate, setCustomEndDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );

  // Total wallet balance across all patrons.
  const totalWalletCredits = patrons.reduce((sum: number, p: PatronWallet) => sum + (Number(p.balance) || 0), 0);

  // Computes all analytics (revenue, order counts, success/cancel rates, category demand)
  // based on the selected time range and the current order data.
  const analytics = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0);
    const endOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59);

    const dateBuckets: { label: string; start: Date; end: Date }[] = [];
    let rangeOverallStart = startOfToday;
    let rangeOverallEnd = now;
    let timeRangeLabel = "Last 7 Days";

    // Populate date buckets based on the chosen time range.
    if (timeRange === "today") {
      timeRangeLabel = "Today";
      rangeOverallStart = startOfToday;
      rangeOverallEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
      for (let h = 0; h < 24; h += 4) {
        const slotStart = new Date(startOfToday.getTime() + h * 60 * 60 * 1000);
        const slotEnd = new Date(startOfToday.getTime() + (h + 4) * 60 * 60 * 1000);
        dateBuckets.push({
          label: `${h === 0 ? "12" : h > 12 ? h - 12 : h}${h >= 12 ? "PM" : "AM"}`,
          start: slotStart,
          end: slotEnd,
        });
      }
    } else if (timeRange === "yesterday") {
      timeRangeLabel = "Yesterday";
      rangeOverallStart = startOfYesterday;
      rangeOverallEnd = endOfYesterday;
      for (let h = 0; h < 24; h += 4) {
        const slotStart = new Date(startOfYesterday.getTime() + h * 60 * 60 * 1000);
        const slotEnd = new Date(startOfYesterday.getTime() + (h + 4) * 60 * 60 * 1000);
        dateBuckets.push({
          label: `${h === 0 ? "12" : h > 12 ? h - 12 : h}${h >= 12 ? "PM" : "AM"}`,
          start: slotStart,
          end: slotEnd,
        });
      }
    } else if (timeRange === "7days") {
      timeRangeLabel = "Last 7 Days";
      rangeOverallStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0);
      rangeOverallEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
      for (let i = 6; i >= 0; i--) {
        const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 0, 0, 0);
        const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 23, 59, 59);
        dateBuckets.push({
          label: dayStart.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
          start: dayStart,
          end: dayEnd,
        });
      }
    } else if (timeRange === "30days") {
      timeRangeLabel = "Last 30 Days";
      rangeOverallStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      rangeOverallEnd = now;
      for (let i = 5; i >= 0; i--) {
        const blockStart = new Date(now.getTime() - (i * 5 + 5) * 24 * 60 * 60 * 1000);
        const blockEnd = new Date(now.getTime() - (i * 5) * 24 * 60 * 60 * 1000);
        dateBuckets.push({
          label: blockEnd.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
          start: blockStart,
          end: blockEnd,
        });
      }
    } else if (timeRange === "custom") {
      timeRangeLabel = "Custom Period";
      const customStart = new Date(`${customStartDate}T00:00:00`);
      const customEnd = new Date(`${customEndDate}T23:59:59`);
      rangeOverallStart = customStart;
      rangeOverallEnd = customEnd;

      // Six slots tile the whole range: the step is derived from the real
      // duration so every order in the range lands in exactly one bucket,
      // and the final slot is clamped to customEnd so short ranges never
      // extend past the selected period.
      const rangeMs = Math.max(60 * 60 * 1000, customEnd.getTime() - customStart.getTime());
      const stepMs = Math.max(1, Math.floor(rangeMs / 6));
      const hourly = stepMs < 24 * 60 * 60 * 1000;

      for (let i = 0; i < 6; i++) {
        const slotStart = new Date(customStart.getTime() + i * stepMs);
        const slotEnd = new Date(Math.min(customStart.getTime() + (i + 1) * stepMs, customEnd.getTime()));
        const label = hourly
          ? `${slotStart.getHours() === 0 ? "12" : slotStart.getHours() > 12 ? slotStart.getHours() - 12 : slotStart.getHours()}${slotStart.getHours() >= 12 ? "PM" : "AM"}`
          : slotStart.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        dateBuckets.push({
          label,
          start: slotStart,
          end: slotEnd,
        });
      }
    }

    // Filter orders that fall within the selected date range.
    const ordersInRange = orders.filter((o) => {
      if (!o.date) return false;
      const d = new Date(o.date);
      return !isNaN(d.getTime()) && d >= rangeOverallStart && d <= rangeOverallEnd;
    });

    const totalOrdersCount = ordersInRange.length;
    const deliveredOrders = ordersInRange.filter((o) => o.status === "Delivered");
    const realizedDeliveredRevenue = deliveredOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const grossBookedRevenue = ordersInRange.reduce((sum, o) => sum + (Number(o.total) || 0), 0);

    const cancelledOrders = ordersInRange.filter(
      (o) => (o.status as string) === "Cancelled" || (o.status as string) === "Refunded"
    );
    const cancelledOrdersCount = cancelledOrders.length;

    const inTransitPipelineOrders = ordersInRange.filter(
      (o) => o.status === "Ordered" || o.status === "Processing" || o.status === "Shipped"
    );
    const pipelineRevenue = inTransitPipelineOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);

    // null means "no data yet" so an empty period never reads as a perfect score.
    const successRate = totalOrdersCount > 0 
      ? Math.round((deliveredOrders.length / totalOrdersCount) * 100) 
      : null;

    const cancelRate = totalOrdersCount > 0 
      ? Math.round((cancelledOrdersCount / totalOrdersCount) * 100) 
      : 0;

    // Build revenue array per bucket (only delivered orders counted),
    // scoped to the selected range so bucket totals cannot exceed the
    // period totals shown on the cards.
    const revenueArray = dateBuckets.map((bucket, bucketIdx) => {
      const isLastBucket = bucketIdx === dateBuckets.length - 1;
      const bucketOrders = ordersInRange.filter((o) => {
        if (!o.date) return false;
        const d = new Date(o.date);
        // Half-open interval on shared bucket edges so an order landing
        // exactly on a boundary is counted exactly once.
        return d >= bucket.start && (d < bucket.end || (isLastBucket && d <= bucket.end)) && o.status === "Delivered";
      });
      return bucketOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    });

    const maxRevenue = Math.max(...revenueArray, 100);

    // Compute category demand from delivered orders.
    const catMap: Record<string, number> = {};
    let totalItemsCount = 0;

    deliveredOrders.forEach((o) => {
      if (!o.items) return;
      const itemsList = o.items.split(",").map((i) => i.trim());
      itemsList.forEach((itemStr) => {
        const cat = resolveItemCategory(itemStr, products);
        const qty = parseItemQuantity(itemStr);
        catMap[cat] = (catMap[cat] || 0) + qty;
        totalItemsCount += qty;
      });
    });

    // Highest-demand categories first — the chart shows the top 4.
    const categoryDistribution = Object.entries(catMap)
      .map(([name, count]) => ({
        name,
        count,
        percentage: totalItemsCount > 0 ? Math.round((count / totalItemsCount) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);

    return {
      dates: dateBuckets.map((b) => b.label),
      revenue: revenueArray,
      maxRevenue,
      realizedDeliveredRevenue,
      grossBookedRevenue,
      totalOrdersCount,
      deliveredOrdersCount: deliveredOrders.length,
      cancelledOrdersCount,
      inTransitCount: inTransitPipelineOrders.length,
      pipelineRevenue,
      successRate,
      cancelRate,
      timeRangeLabel,
      categories: categoryDistribution,
    };
  }, [timeRange, customStartDate, customEndDate, orders, products]);

  // Helper to apply status-based styling to badge elements.
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Delivered":
        return "text-green-600 bg-green-500/10 border-green-500/20";
      case "Shipped":
        return "text-blue-500 bg-blue-500/10 border-blue-500/20";
      case "Processing":
        return "text-amber-500 bg-amber-500/10 border-amber-500/20";
      case "Cancelled":
      case "Refunded":
        return "text-red-500 bg-red-500/10 border-red-500/20";
      default:
        return "text-[var(--gold)] bg-[var(--gold)]/10 border-[var(--gold)]/20";
    }
  };

  return (
    <div className="flex flex-col gap-8 animate-fadein font-sans text-left select-none">
      
      {/* ── 1. Global Store Health Overview (always visible) ── */}
      <div>
        <div className="flex justify-between items-center mb-3">
          <span className="text-[9px] uppercase tracking-[0.25em] text-[var(--gold)] font-extrabold block">
            Store Master Health Overview
          </span>
          <span className="text-[8.5px] text-[var(--muted)] font-mono">Realtime Ledger Status</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total active catalog products */}
          <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-5 shadow-sm hover:border-[var(--gold)]/40 transition-all flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold">Total Master Products</span>
              <div className="p-2 bg-[var(--gold)]/10 text-[var(--gold)] rounded-xl">
                <Package size={15} />
              </div>
            </div>
            <div className="mt-3">
              <h3 className="font-serif text-2xl md:text-3xl font-bold text-[var(--text)]">{products.length}</h3>
              <p className="text-[8.5px] text-[var(--gold)] font-bold tracking-wider uppercase mt-0.5">
                Active Catalog Items
              </p>
            </div>
          </div>

          {/* Pending orders that need fulfillment */}
          <div className="bg-[var(--card-bg)] border border-amber-500/30 rounded-3xl p-5 shadow-sm hover:border-amber-500/60 transition-all flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <span className="text-[9px] uppercase tracking-wider text-amber-600 font-bold">Active Pending Orders</span>
              <div className="p-2 bg-amber-500/10 text-amber-600 rounded-xl">
                <ShoppingBag size={15} />
              </div>
            </div>
            <div className="mt-3">
              <h3 className="font-serif text-2xl md:text-3xl font-bold text-amber-600">{activeOrders}</h3>
              <p className="text-[8.5px] text-[var(--muted)] tracking-wider uppercase font-semibold mt-0.5">
                Needs Atelier Fulfillment
              </p>
            </div>
          </div>

          {/* Registered VIP patrons */}
          <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-5 shadow-sm hover:border-[var(--gold)]/40 transition-all flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold">Registered VIP Patrons</span>
              <div className="p-2 bg-[var(--gold)]/10 text-[var(--gold)] rounded-xl">
                <Users size={15} />
              </div>
            </div>
            <div className="mt-3">
              <h3 className="font-serif text-2xl md:text-3xl font-bold text-[var(--text)]">{patrons.length}</h3>
              <p className="text-[8.5px] text-[var(--muted)] tracking-wider uppercase font-semibold mt-0.5">
                Private Circle Directory
              </p>
            </div>
          </div>

          {/* Total store credits in circulation */}
          <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-5 shadow-sm hover:border-[var(--gold)]/40 transition-all flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold">Circulating Store Credits</span>
              <div className="p-2 bg-[var(--gold)]/10 text-[var(--gold)] rounded-xl">
                <Wallet size={15} />
              </div>
            </div>
            <div className="mt-3">
              <h3 className="font-serif text-2xl md:text-3xl font-bold text-[var(--gold)]">
                {currency}{totalWalletCredits.toLocaleString()}
              </h3>
              <p className="text-[8.5px] text-[var(--muted)] tracking-wider uppercase font-semibold mt-0.5">
                Total Member Wallet Balances
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Global Time‑Range Filter ── */}
      <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5">
            Financial &amp; Fulfillment Insights
          </span>
          <h3 className="font-serif text-base font-semibold text-[var(--text)]">
            Viewing Period: <span className="text-[var(--gold)]">{analytics.timeRangeLabel}</span>
          </h3>
        </div>

        <div className="flex items-center gap-1.5 bg-[var(--bg)]/80 p-1.5 rounded-2xl border border-[var(--border)] overflow-x-auto no-scrollbar">
          {[
            { id: "today" as const, label: "Today" },
            { id: "yesterday" as const, label: "Yesterday" },
            { id: "7days" as const, label: "Last 7 Days" },
            { id: "30days" as const, label: "Last 30 Days" },
            { id: "custom" as const, label: "Custom Range" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTimeRange(tab.id)}
              className={`px-3 py-1.5 text-[9px] uppercase font-bold tracking-wider rounded-xl transition-all cursor-pointer whitespace-nowrap active:scale-95 ${
                timeRange === tab.id
                  ? "bg-[var(--gold)] text-black font-black shadow-sm scale-105"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom date picker when custom range is selected */}
      {timeRange === "custom" && (
        <div className="flex items-center gap-3 p-3.5 bg-[var(--card-bg)] border border-[var(--gold)]/40 rounded-2xl animate-fadein text-xs -mt-4 shadow-sm">
          <Calendar size={15} className="text-[var(--gold)] shrink-0" />
          <span className="text-[9px] uppercase tracking-wider font-bold text-[var(--muted)]">Select Date Range:</span>
          <input
            type="date"
            value={customStartDate}
            onChange={(e) => setCustomStartDate(e.target.value)}
            className="bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-1.5 text-[10px] font-mono text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
          />
          <span className="text-[var(--muted)] text-[11px] font-bold">to</span>
          <input
            type="date"
            value={customEndDate}
            onChange={(e) => setCustomEndDate(e.target.value)}
            className="bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-1.5 text-[10px] font-mono text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
          />
        </div>
      )}

      {/* ── 3. Performance summary cards for the selected period ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Realized net revenue from delivered orders */}
        <div className="bg-[var(--card-bg)] border border-green-500/30 rounded-3xl p-5 flex flex-col justify-between min-h-[140px] shadow-sm hover:border-green-500/60 transition-all">
          <div className="flex justify-between items-start">
            <span className="text-[9px] uppercase tracking-widest text-green-600 font-bold">
              Realized Net Revenue
            </span>
            <div className="p-2 bg-green-500/10 rounded-xl text-green-600 shrink-0">
              <TrendingUp size={15} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="font-serif text-2xl md:text-3xl font-bold text-[var(--text)]">
              {currency}{analytics.realizedDeliveredRevenue.toLocaleString()}
            </h3>
            <p className="text-[8.5px] text-[var(--muted)] tracking-wider uppercase font-semibold mt-0.5">
              Delivered: {analytics.deliveredOrdersCount} | Gross: {currency}{analytics.grossBookedRevenue.toLocaleString()}
            </p>
          </div>
        </div>

        {/* Order success rate */}
        <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-5 flex flex-col justify-between min-h-[140px] shadow-sm hover:border-[var(--gold)]/50 transition-all">
          <div className="flex justify-between items-start">
            <span className="text-[9px] uppercase tracking-widest text-[var(--gold)] font-bold">
              Order Success Rate
            </span>
            <div className="p-2 bg-[var(--gold)]/10 rounded-xl text-[var(--gold)] shrink-0">
              <CheckCircle2 size={15} />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <h3 className={`font-serif text-2xl md:text-3xl font-bold ${
                analytics.successRate === null ? "text-[var(--muted)]" : "text-green-600"
              }`}>
                {analytics.successRate === null ? "N/A" : `${analytics.successRate}%`}
              </h3>
              <span className="text-[8.5px] text-green-600 font-bold uppercase">Fulfilled</span>
            </div>
            <p className="text-[8.5px] text-[var(--muted)] tracking-wider uppercase font-semibold mt-0.5">
              {analytics.successRate === null
                ? "No orders in this period"
                : `${analytics.deliveredOrdersCount} of ${analytics.totalOrdersCount} orders delivered`}
            </p>
          </div>
        </div>

        {/* Cancel / return rate */}
        <div className={`bg-[var(--card-bg)] border rounded-3xl p-5 flex flex-col justify-between min-h-[140px] shadow-sm transition-all ${
          analytics.cancelRate > 15 ? "border-red-500/40 bg-red-500/5" : "border-[var(--border)]"
        }`}>
          <div className="flex justify-between items-start">
            <span className={`text-[9px] uppercase tracking-widest font-bold ${
              analytics.cancelRate > 0 ? "text-red-500" : "text-[var(--muted)]"
            }`}>
              Cancel / Return Rate
            </span>
            <div className="p-2 bg-red-500/10 rounded-xl text-red-500 shrink-0">
              <XCircle size={15} />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <h3 className={`font-serif text-2xl md:text-3xl font-bold ${
                analytics.cancelRate > 0 ? "text-red-500" : "text-[var(--text)]"
              }`}>
                {analytics.cancelRate}%
              </h3>
              <span className="text-[8.5px] text-red-500 font-bold uppercase">
                {analytics.cancelledOrdersCount} Cancelled
              </span>
            </div>
            <p className="text-[8.5px] text-[var(--muted)] tracking-wider uppercase font-semibold mt-0.5">
              Lost / Refunded in period
            </p>
          </div>
        </div>

        {/* Orders currently in the fulfillment pipeline (in transit) */}
        <div className="bg-[var(--card-bg)] border border-blue-500/30 rounded-3xl p-5 flex flex-col justify-between min-h-[140px] shadow-sm hover:border-blue-500/50 transition-all">
          <div className="flex justify-between items-start">
            <span className="text-[9px] uppercase tracking-widest text-blue-500 font-bold">
              Active In-Transit Pipeline
            </span>
            <div className="p-2 bg-blue-500/10 rounded-xl text-blue-500 shrink-0">
              <Truck size={15} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="font-serif text-2xl md:text-3xl font-bold text-[var(--text)]">
              {analytics.inTransitCount} Orders
            </h3>
            <p className="text-[8.5px] text-blue-500 tracking-wider uppercase font-semibold mt-0.5">
              Worth {currency}{analytics.pipelineRevenue.toLocaleString()} in transit
            </p>
          </div>
        </div>
      </div>

      {/* ── 4. Command Center navigation hub ── */}
      <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 shadow-sm">
        <div className="flex justify-between items-center border-b border-[var(--border)]/40 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Layers size={16} className="text-[var(--gold)]" />
            <h4 className="font-serif text-base font-semibold text-[var(--text)]">
              Atelier Management Command Center
            </h4>
          </div>
          <span className="text-[8.5px] uppercase tracking-widest text-[var(--gold)] font-mono font-bold">
            25+ Modules Online
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {[
            { label: "Master Products", icon: Package, href: "/admin?tab=products" },
            { label: "Direct Orders", icon: ShoppingBag, href: "/admin?tab=orders" },
            { label: "Theme Options", icon: Palette, href: "/admin/theme-options" },
            { label: "Section Order", icon: Layers, href: "/admin?tab=layout_builder" },
            { label: "Promo Coupons", icon: Tag, href: "/admin?tab=coupons" },
            { label: "Flagship Outlets", icon: Building2, href: "/admin?tab=outlets" },
            { label: "Priority Waitlist", icon: Bell, href: "/admin?tab=waitlist" },
            { label: "Bank Gateways", icon: Landmark, href: "/admin?tab=gateways" },
          ].map((item, idx) => (
            <Link
              key={idx}
              href={item.href}
              className="p-3 bg-[var(--bg)]/40 hover:bg-[var(--gold)]/10 border border-[var(--border)] hover:border-[var(--gold)]/40 rounded-2xl flex flex-col items-center justify-center gap-2 text-center transition-all group active:scale-95 shadow-sm"
            >
              <item.icon size={18} className="text-[var(--muted)] group-hover:text-[var(--gold)] transition-colors" />
              <span className="text-[8px] sm:text-[8.5px] uppercase font-bold text-[var(--text)]/80 group-hover:text-[var(--gold)] leading-tight">
                {item.label}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* ── 5. Revenue chart and category demand distribution ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* SVG revenue chart */}
        <div className="lg:col-span-7 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-center border-b border-[var(--border)]/40 pb-4 mb-6">
            <div>
              <span className="text-[8px] uppercase tracking-[0.25em] text-green-600 font-bold block mb-0.5">
                Realized Cash Curve ({currency}{analytics.realizedDeliveredRevenue.toLocaleString()})
              </span>
              <h4 className="font-serif text-base font-semibold text-[var(--text)]">
                Delivered Revenue Stream
              </h4>
            </div>
            <span className="text-[8px] text-green-600 bg-green-500/10 px-2.5 py-0.5 rounded-full border border-green-500/20 uppercase font-bold">
              ● Delivered Only
            </span>
          </div>

          {/* Dynamically renders the revenue chart as an SVG */}
          {(() => {
            const numPoints = analytics.revenue.length;
            const chartPoints = analytics.revenue.map((val, idx) => {
              const x = numPoints > 1 ? (idx / (numPoints - 1)) * 430 + 10 : 225;
              const y = 140 - (val / (analytics.maxRevenue || 1)) * 110;
              return { x, y, val, date: analytics.dates[idx] };
            });

            const linePath = chartPoints.map((p, idx) => (idx === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(" ");
            const areaPath = linePath ? `${linePath} L 440 140 L 10 140 Z` : "";

            return (
              <div className="relative w-full flex flex-col items-center">
                <svg viewBox="0 0 450 160" className="w-full h-auto text-green-500 overflow-visible" aria-hidden="true">
                  <defs>
                    <linearGradient id="commandDeliveredChartGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity="0.35"/>
                      <stop offset="100%" stopColor="#10b981" stopOpacity="0"/>
                    </linearGradient>
                  </defs>
                  
                  <line x1="10" y1="30" x2="440" y2="30" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3" />
                  <line x1="10" y1="85" x2="440" y2="85" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3" />
                  <line x1="10" y1="140" x2="440" y2="140" stroke="currentColor" strokeOpacity="0.15" />

                  {areaPath && <path d={areaPath} fill="url(#commandDeliveredChartGrad)" className="animate-fadein" />}
                  {linePath && <path d={linePath} fill="none" stroke="currentColor" strokeWidth="2.5" className="animate-fadein" />}

                  {chartPoints.map((p, i) => (
                    <g key={i} className="group/node cursor-pointer">
                      <circle cx={p.x} cy={p.y} r="4.5" fill="#10b981" stroke="var(--card-bg)" strokeWidth="2" className="transition-all duration-300 group-hover/node:r-6" />
                      <text x={p.x} y={p.y - 12} textAnchor="middle" className="text-[8px] font-mono fill-[var(--text)] font-bold opacity-0 group-hover/node:opacity-100 transition-opacity">
                        {currency}{p.val}
                      </text>
                    </g>
                  ))}
                </svg>
                
                <div className="flex justify-between w-full mt-4 text-[8.5px] sm:text-[9px] text-[var(--muted)] font-mono uppercase tracking-wider px-1">
                  {analytics.dates.map((date, i) => (
                    <span key={i}>{date}</span>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Category demand distribution bars */}
        <div className="lg:col-span-5 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-center border-b border-[var(--border)]/40 pb-4 mb-6">
            <div>
              <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5">Fulfillment Demographics</span>
              <h4 className="font-serif text-base font-semibold text-[var(--text)]">Delivered by Category</h4>
            </div>
            <span className="text-[8px] text-[var(--muted)] uppercase font-semibold font-mono">
              {analytics.deliveredOrdersCount} Delivered Orders
            </span>
          </div>

          <div className="space-y-5 flex-1 flex flex-col justify-center">
            {analytics.categories.length > 0 ? (
              analytics.categories.map((cat) => (
                <div key={cat.name} className="space-y-1.5 text-left">
                  <div className="flex justify-between items-baseline">
                    <span className="text-[10.5px] uppercase tracking-wider text-[var(--text)] font-bold">{cat.name}</span>
                    <span className="text-[9.5px] font-mono text-green-600 font-bold">
                      {cat.percentage}% ({cat.count} items)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[var(--bg)] border border-[var(--border)]/60 rounded-full overflow-hidden">
                    <div 
                      style={{ width: `${cat.percentage}%` }}
                      className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-1000 ease-out"
                    />
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center text-xs text-[var(--muted)] py-10">
                No delivered items recorded in this period.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── 6. Recent 5 orders widget ── */}
      <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm">
        <div className="p-6 border-b border-[var(--border)]/40 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Clock size={16} className="text-[var(--gold)]" />
            <div>
              <h4 className="font-serif text-base font-semibold text-[var(--text)]">
                Recent 5 Orders Pipeline
              </h4>
              <span className="text-[8.5px] text-[var(--muted)] uppercase font-mono block mt-0.5">
                Realtime direct transactions from store checkouts
              </span>
            </div>
          </div>

          <Link
            href="/admin?tab=orders"
            className="text-[9px] uppercase tracking-wider font-bold text-[var(--gold)] hover:underline flex items-center gap-1"
          >
            View All {orders.length} Orders <ArrowRight size={10} />
          </Link>
        </div>

        {orders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border)]/40 text-[var(--gold)] uppercase tracking-widest font-bold bg-[var(--bg)]/40 text-[8.5px]">
                  <th className="py-3.5 px-6">Order ID</th>
                  <th className="py-3.5 px-6">Patron Name</th>
                  <th className="py-3.5 px-6">Date</th>
                  <th className="py-3.5 px-6 text-center">Fulfillment Status</th>
                  <th className="py-3.5 px-6 text-right">Total Amount</th>
                  <th className="py-3.5 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]/30 font-sans text-[11px]">
                {orders.slice(0, 5).map((order) => (
                  <tr key={order.id} className="hover:bg-[var(--bg)]/40 transition-colors">
                    <td className="py-3.5 px-6 font-mono font-bold text-[var(--gold)]">
                      #{order.id}
                    </td>
                    <td className="py-3.5 px-6">
                      <div className="flex flex-col">
                        <span className="font-bold text-[var(--text)]">{order.patronName}</span>
                        <span className="text-[9px] text-[var(--muted)] font-mono">{order.email}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-6 font-mono text-[var(--muted)]">
                      {order.date}
                    </td>
                    <td className="py-3.5 px-6 text-center">
                      <span className={`px-2.5 py-0.5 rounded-full border text-[8px] uppercase font-bold tracking-wider ${getStatusBadge(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right font-serif font-bold text-sm text-[var(--text)]">
                      {currency}{Number(order.total || 0).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrderDetails && setSelectedOrderDetails(order)}
                        className="px-3 py-1 bg-[var(--bg)] hover:bg-[var(--gold)] text-[var(--text)] hover:text-black border border-[var(--border)] hover:border-[var(--gold)] text-[8.5px] uppercase font-bold tracking-wider rounded-lg transition-all cursor-pointer inline-flex items-center gap-1 shadow-sm active:scale-95"
                      >
                        <Eye size={10} /> View Invoice
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 text-xs text-[var(--muted)]">
            No direct orders logged yet.
          </div>
        )}
      </div>

      {/* ── 7. Low stock alert hub ── */}
      {lowStockItems.length > 0 && (
        <div className="bg-[var(--card-bg)] border border-red-500/30 rounded-3xl p-6 md:p-8 shadow-sm text-left animate-fadein">
          <div className="flex items-center justify-between border-b border-[var(--border)]/40 pb-4 mb-5">
            <div className="flex items-center gap-2 text-red-500 font-bold text-sm uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
              <span>Low Stock Alerts ({lowStockItems.length})</span>
            </div>
            <span className="text-[9px] uppercase text-[var(--muted)] tracking-widest font-semibold">Immediate attention required</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-80 overflow-y-auto no-scrollbar pr-1">
            {lowStockItems.map((item) => (
              <div key={`${String(item.productId ?? "p")}-${String(item.sku ?? "sku")}-${String(item.color ?? "clr")}`} className="p-4 border border-[var(--border)] bg-[var(--bg)]/40 hover:border-[var(--gold)]/40 rounded-2xl flex items-center justify-between gap-3 transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative w-11 h-13 rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg)] shrink-0 shadow-sm">
                    <img loading="lazy" decoding="async" src={item.image} alt={item.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="text-left min-w-0">
                    <h4 className="font-serif text-xs font-bold text-[var(--text)] truncate max-w-[130px]">{item.title}</h4>
                    <span className="text-[9px] text-[var(--gold)] font-mono uppercase block mt-1">{item.sku} · {item.color}</span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span className={`text-[8px] uppercase tracking-wider font-extrabold px-2.5 py-0.5 rounded-full ${
                    item.stock === 0 ? "bg-red-500/15 text-red-500" : "bg-amber-500/15 text-amber-600"
                  }`}>
                    {item.stock === 0 ? "Out of Stock" : `${item.stock} Left`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const originalProduct = products.find(p => p.id === item.productId);
                      if (originalProduct) handleEditClick(originalProduct);
                    }}
                    className="text-[8.5px] uppercase tracking-wider font-bold text-[var(--gold)] hover:underline cursor-pointer"
                  >
                    Adjust Stock ➔
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── 8. Quick demo seeder utility ── */}
      <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-sm text-left">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5">Quick Setup Utility</span>
            <h4 className="font-serif text-base font-semibold text-[var(--text)]">Atelier Demo Seeder &amp; Reset</h4>
            <p className="text-xs text-[var(--muted)] font-light leading-relaxed mt-1">
              Restore demo products, categories, size charts, and blog posts into the database with one click.
            </p>
            {seedEnabled === false && (
              <p className="text-xs text-red-500 font-semibold mt-1">
                Disabled in this environment — set ALLOW_DEMO_RESEED=true to enable.
              </p>
            )}
          </div>
          
          <button
            type="button"
            onClick={handleImportDemoContent}
            disabled={isImporting || seedEnabled === false}
            className="py-3 px-6 bg-[var(--gold)] text-black hover:bg-white text-[9.5px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 shrink-0 shadow-md active:scale-95"
          >
            {isImporting ? "Importing Demo..." : "Import Demo Content"}
          </button>
        </div>
      </div>

    </div>
  );
}
