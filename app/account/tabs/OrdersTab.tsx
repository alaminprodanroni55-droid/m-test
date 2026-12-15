// app/account/tabs/OrdersTab.tsx
//
// Client-side order history view for logged-in patrons.
// Renders a searchable order list plus an expandable fulfillment tracker.
// Raw order item strings are parsed via `parseOrderDetails` to resolve
// product details, gift items, payment info, and advance amounts.

"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { CheckCircle2, Truck, Eye, MessageSquare, Search, ExternalLink, RotateCcw } from "lucide-react";
import { parseOrderDetails } from "@/lib/orderParser";
import type { Product } from "@/types/ecommerce";
import { useTranslation } from "@/context/LanguageContext";
import { useCart } from "@/context/CartContext";
import { useFeedback } from "@/context/FeedbackContext";
import SmartImage from "@/components/ui/SmartImage";

export interface Order {
  id: string;
  date: string;
  status: "Ordered" | "Processing" | "Shipped" | "Delivered" | string;
  total: number;
  items: string;
  patronName?: string;
  phone?: string;
  address?: string;
  city?: string;
  postcode?: string;
}

interface OrdersTabProps {
  orders: Order[];
  products: Product[];
  currency: string;
  defaultRecipientName: string;
}

export default function OrdersTab({
  orders,
  products,
  currency,
  defaultRecipientName,
}: OrdersTabProps) {
  const { t } = useTranslation();
  const { addToCart, setCartOpen } = useCart();
  const { showToast } = useFeedback();
  // Search input value used to filter the order list.
  const [orderSearchQuery, setOrderSearchQuery] = useState("");
  // Order currently expanded in the tracker. Defaults to the most recent one.
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(orders[0]?.id || null);

  // Filter by order ID, status, or item description (case-insensitive).
  const filteredOrders = useMemo(() => {
    if (!orderSearchQuery.trim()) return orders;
    const q = orderSearchQuery.toLowerCase().trim();
    return orders.filter(
      (o) =>
        o.id.toLowerCase().includes(q) ||
        o.status.toLowerCase().includes(q) ||
        o.items.toLowerCase().includes(q)
    );
  }, [orders, orderSearchQuery]);

  // Tailwind classes for the status badge; unknown statuses fall back to gold.
  const statusColor = (status: string) => {
    if (status === "Delivered") return "text-green-600 bg-green-500/10 border-green-500/20";
    if (status === "Shipped") return "text-blue-500 bg-blue-500/10 border-blue-500/20";
    if (status === "Processing") return "text-amber-500 bg-amber-500/10 border-amber-500/20";
    return "text-[var(--gold)] bg-[var(--gold)]/10 border-[var(--gold)]/20";
  };

  // Reorder: re-add every purchasable line of a past order to the cart.
  // Free gifts are skipped; lines whose product/variant no longer exists are
  // counted as unavailable and reported honestly in the summary toast.
  const handleReorder = (order: Order) => {
    const { parsedList } = parseOrderDetails(order.items, products);
    let addedCount = 0;
    let unavailableCount = 0;

    parsedList.forEach((item) => {
      if (item.isFreeGift) return;
      const product = item.product;
      const variant =
        product?.variants?.find(
          (v) => (v.color || "").trim().toLowerCase() === item.variant.trim().toLowerCase()
        ) || product?.variants?.[0];

      if (!product || !variant) {
        unavailableCount += item.quantity;
        return;
      }

      for (let i = 0; i < item.quantity; i++) {
        if (addToCart(product, variant, item.size, false)) addedCount += 1;
        else unavailableCount += 1;
      }
    });

    if (addedCount > 0) {
      setCartOpen(true);
      showToast(
        t("account.orders.reorderSuccess", "{count} item(s) from order #{id} were added to your cart.")
          .replace("{count}", String(addedCount))
          .replace("{id}", order.id),
        "success"
      );
    } else {
      showToast(
        t("account.orders.reorderUnavailable", "These items are no longer available and could not be added to your cart."),
        "error"
      );
    }
  };

  return (
    <div className="animate-fadein text-left">
      {/* Section header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6 pb-3 border-b border-[var(--border)]">
        <h3 className="font-serif text-xl text-[var(--text)]">{t("account.orders.headerTitle", "Order Directory & Live Tracker")}</h3>
        <span className="text-[10px] text-[var(--gold)] font-mono font-bold uppercase tracking-wider">
          {t("account.orders.ordersLogged", "{count} Orders Logged").replace("{count}", String(orders.length))}
        </span>
      </div>

      {/* Search only makes sense when there is at least one order */}
      {orders.length > 0 && (
        <div className="relative mb-6">
          <input
            type="text"
            value={orderSearchQuery}
            onChange={(e) => setOrderSearchQuery(e.target.value)}
            placeholder={t("account.orders.searchPlaceholder", "Search orders by Order ID (#MS-...), status, or item title...")}
            className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 pl-9 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
          />
          <Search size={13} className="absolute left-3.5 top-3 text-[var(--muted)]" />
        </div>
      )}

      {/* Expanded tracker for the selected order (IIFE so we can early-return) */}
      {trackingOrderId && (() => {
        const matchedOrder = orders.find((o) => o.id === trackingOrderId);
        if (!matchedOrder) return null;

        // Decode the raw items blob into structured fields used below.
        const {
          parsedList,
          advancePaid,
          paymentMethodName,
          senderInfo,
          trxInfo,
          refInfo,
          proofUrl,
        } = parseOrderDetails(matchedOrder.items, products);

        // Derive step flags from the current status so the stepper and
        // progress bar stay in sync without extra state.
        const currentStatus = matchedOrder.status || "Ordered";
        const isProcessing = currentStatus === "Processing" || currentStatus === "Shipped" || currentStatus === "Delivered";
        const isShipped = currentStatus === "Shipped" || currentStatus === "Delivered";
        const isDelivered = currentStatus === "Delivered";
        const progressPct = isDelivered ? "100%" : isShipped ? "66%" : isProcessing ? "33%" : "0%";

        // Clamp to zero in case advance exceeds total (overpayment/refund case).
        const netDueAmount = Math.max(0, matchedOrder.total - advancePaid);

        return (
          <div className="mb-8 p-5 md:p-7 bg-[var(--bg)]/70 border border-[var(--gold)]/40 rounded-3xl shadow-lg animate-fadein space-y-6 overflow-hidden w-full">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-[var(--border)]/60 pb-4">
              <div className="space-y-0.5 min-w-0">
                <span className="text-[8px] uppercase tracking-[0.3em] text-[var(--gold)] font-bold block">
                  {t("account.orders.trackerTitle", "Live Fulfillment Tracker")}
                </span>
                <div className="flex items-center gap-3 flex-wrap">
                  <h4 className="font-serif text-base font-bold text-[var(--text)]">
                    {t("account.orders.trackingOrder", "Tracking Order: ")}<span className="text-[var(--gold)]">#{matchedOrder.id}</span>
                  </h4>
                  <span className={`text-[8.5px] uppercase font-bold tracking-widest px-2.5 py-0.5 rounded-full border ${statusColor(currentStatus)}`}>
                    {t(`account.orders.status.${currentStatus}`, currentStatus)}
                  </span>
                </div>
              </div>

              {/* Collapse the tracker back to the list */}
              <button
                type="button"
                onClick={() => setTrackingOrderId(null)}
                className="text-[9px] uppercase tracking-widest text-red-500 hover:underline font-bold cursor-pointer shrink-0"
              >
                {t("account.orders.closeTracker", "Close Tracker")}
              </button>
            </div>

            {/* Fulfillment stepper; the inner bar width reflects the current step */}
            <div className="p-4 bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl overflow-hidden">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 relative select-none">
                {/* Connector: vertical on mobile, horizontal from sm up. Each
                    orientation gets its own fill (height vs width) so the
                    progress stays visible in both layouts. */}
                <div className="absolute left-[13px] sm:left-0 top-[26px] sm:top-1/2 -translate-y-1/2 h-full sm:h-0.5 w-0.5 sm:w-full bg-[var(--border)] -z-10">
                  <div
                    style={{ height: progressPct }}
                    className="sm:hidden w-full bg-green-500 transition-all duration-700"
                  />
                  <div
                    style={{ width: progressPct }}
                    className="hidden sm:block h-full bg-green-500 transition-all duration-700"
                  />
                </div>

                {[
                  { step: "Ordered", icon: CheckCircle2, active: true, isCurrent: currentStatus === "Ordered", detail: "received" },
                  { step: "Processing", icon: CheckCircle2, active: isProcessing, isCurrent: currentStatus === "Processing", detail: "checked" },
                  { step: "Shipped", icon: Truck, active: isShipped, isCurrent: currentStatus === "Shipped", detail: "transit" },
                  { step: "Delivered", icon: CheckCircle2, active: isDelivered, isCurrent: currentStatus === "Delivered", detail: "handed" },
                ].map((item, idx) => (
                  <div key={idx} className="flex sm:flex-col items-center gap-3 sm:gap-2 text-left sm:text-center">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center border-2 ${
                      item.isCurrent
                        ? "bg-green-500/10 border-green-500 text-green-500 animate-pulse"
                        : item.active
                        ? "bg-green-500 border-green-500 text-white"
                        : "bg-[var(--card-bg)] border-[var(--border)] text-[var(--muted)]"
                    }`}>
                      <item.icon size={12} />
                    </div>
                    <div className="flex flex-col">
                      <span className={`text-[10px] uppercase tracking-wider font-bold ${item.active ? "text-[var(--text)]" : "text-[var(--muted)]"}`}>
                        {t(`account.orders.status.${item.step}`, item.step)}
                      </span>
                      <span className="text-[8px] text-[var(--muted)] font-mono">{t(`account.orders.detail.${item.detail}`, item.detail)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Itemized product and gift list for this order */}
            <div className="space-y-2.5">
              <span className="text-[9px] uppercase tracking-widest text-[var(--gold)] font-bold block">
                {t("account.orders.summaryTitle", "Ordered Itemized Summary ({count} Items)").replace("{count}", String(parsedList.length))}
              </span>

              <div className="grid grid-cols-1 gap-2.5">
                {parsedList.map((item, idx) => (
                  <div key={idx} className="p-3 bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl flex items-center justify-between gap-3 shadow-sm">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-11 h-14 rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg)] shrink-0">
                        <SmartImage src={item.image} alt={item.title} sizes="44px" className="object-cover" />
                      </div>
                      <div className="space-y-0.5 min-w-0 text-left">
                        <h5 className="font-serif text-xs font-bold text-[var(--text)] truncate">{item.title}</h5>
                        <span className="text-[9px] text-[var(--gold)] font-mono uppercase block">
                          {item.variant} · {item.size}
                        </span>
                        {item.isFreeGift && (
                          <span className="inline-block text-[7.5px] font-bold text-green-600 bg-green-500/10 px-1.5 py-0.5 rounded border border-green-500/20 uppercase">
                            {t("account.orders.freeGiftBadge", "Free Gift")}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end shrink-0 font-mono">
                      <span className="text-xs font-bold text-[var(--text)]">
                        {item.isFreeGift ? t("account.orders.free", "FREE") : `${currency}${(item.price * item.quantity).toLocaleString()}`}
                      </span>
                      <span className="text-[9px] text-[var(--muted)]">{t("account.orders.qtyLabel", "Qty: x{count}").replace("{count}", String(item.quantity))}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Delivery address (left) and payment breakdown (right) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="p-4 bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl space-y-1.5 text-left overflow-hidden">
                <span className="text-[8px] uppercase tracking-widest text-[var(--muted)] font-bold block">
                  {t("account.orders.deliveryDest", "DELIVERY DESTINATION")}
                </span>
                <h5 className="font-bold text-xs text-[var(--text)]">{matchedOrder.patronName || defaultRecipientName}</h5>
                <p className="text-[10px] text-[var(--muted)] leading-relaxed">
                  {matchedOrder.address || t("account.orders.standardAddress", "Standard Address")}, {matchedOrder.city || ""} {matchedOrder.postcode ? `(${matchedOrder.postcode})` : ""}
                </p>
                {matchedOrder.phone && (
                  <p className="text-[10px] text-[var(--gold)] font-mono font-bold pt-1">{t("account.orders.phoneLabel", "Phone: {phone}").replace("{phone}", matchedOrder.phone)}</p>
                )}
              </div>

              <div className="p-4 bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl space-y-2 text-left font-mono overflow-hidden">
                <span className="text-[8px] uppercase tracking-widest text-[var(--muted)] font-bold block font-sans">
                  {t("account.orders.financialSummary", "FINANCIAL SUMMARY")}
                </span>

                <div className="flex justify-between text-[10px] text-[var(--muted)] font-sans flex-wrap gap-1">
                  <span>{t("account.orders.paymentMethod", "Payment Method:")}</span>
                  <strong className="text-[var(--text)] font-semibold">{paymentMethodName}</strong>
                </div>

                {senderInfo && (
                  <div className="flex justify-between text-[9px] text-[var(--muted)] font-sans">
                    <span>{t("account.orders.senderAccount", "Sender Account:")}</span>
                    <strong className="text-[var(--text)] font-mono">{senderInfo}</strong>
                  </div>
                )}

                {(trxInfo || refInfo) && (
                  <div className="flex justify-between text-[9px] text-[var(--muted)] font-sans">
                    <span>{t("account.orders.trxRef", "TrxID / Ref:")}</span>
                    <strong className="text-[var(--gold)] font-mono font-bold">{trxInfo || refInfo}</strong>
                  </div>
                )}

                {proofUrl && (
                  <div className="pt-0.5 text-[9px]">
                    <a
                      href={proofUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--gold)] hover:underline font-sans font-bold flex items-center gap-1"
                    >
                      {t("account.orders.viewProof", "View Uploaded Payment Proof")} <ExternalLink size={10} />
                    </a>
                  </div>
                )}

                <div className="flex justify-between text-[10px] text-[var(--muted)] font-sans pt-1 border-t border-[var(--border)]/30">
                  <span>{t("account.orders.orderTotal", "Order Total:")}</span>
                  <strong className="text-[var(--text)]">{currency}{matchedOrder.total.toLocaleString()}</strong>
                </div>

                {/* Only show advance row when something was actually paid up front */}
                {advancePaid > 0 && (
                  <div className="flex justify-between text-[10px] text-green-600 font-bold font-sans">
                    <span>{t("account.orders.advanceReceived", "Advance Received:")}</span>
                    <span>-{currency}{advancePaid.toLocaleString()}</span>
                  </div>
                )}

                <div className="flex justify-between text-xs font-bold text-[var(--gold)] pt-1.5 border-t border-[var(--border)]/50 font-serif">
                  <span>{netDueAmount === 0 ? t("account.orders.prepaid", "100% PREPAID") : t("account.orders.netDue", "NET DUE AMOUNT")}:</span>
                  <span>{currency}{netDueAmount.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-between items-center gap-3 border-t border-[var(--border)]/40 pt-4">
              <Link
                href="/contact"
                className="text-[9px] uppercase tracking-widest text-[var(--gold)] hover:underline font-bold flex items-center gap-1.5"
              >
                <MessageSquare size={12} /> {t("account.orders.contactSupport", "Contact Concierge Support")}
              </Link>
              <button
                type="button"
                onClick={() => setTrackingOrderId(null)}
                className="px-5 py-2 bg-[var(--gold)] text-black text-[9px] font-bold uppercase tracking-widest rounded-xl hover:bg-white transition-colors cursor-pointer"
              >
                {t("account.orders.doneReviewing", "Done Reviewing")}
              </button>
            </div>
          </div>
        );
      })()}

      {/* Order list; each row opens the tracker above */}
      <div className="flex flex-col gap-4">
        {filteredOrders.length > 0 ? (
          filteredOrders.map((order) => {
            // Parse to build the item summary line under each order.
            const { parsedList } = parseOrderDetails(order.items, products);

            return (
              <div
                key={order.id}
                className="p-5 border border-[var(--border)] rounded-2xl flex flex-col sm:flex-row justify-between sm:items-center gap-4 hover:border-[var(--gold)]/40 transition-colors bg-[var(--bg)]/20"
              >
                <div className="flex flex-col gap-1 text-left min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="font-serif text-sm font-bold text-[var(--text)]">#{order.id}</span>
                    <span className={`text-[9px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full border ${statusColor(order.status)}`}>
                      {t(`account.orders.status.${order.status}`, order.status)}
                    </span>
                  </div>
                  <span className="text-[10px] text-[var(--muted)] font-medium line-clamp-1">
                    {parsedList.map((i) => `${i.title} (x${i.quantity})`).join(", ")}
                  </span>
                  <span className="text-[9px] text-[var(--muted)] font-mono">{order.date}</span>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-serif text-base font-bold text-[var(--text)]">
                    {currency}{order.total.toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleReorder(order)}
                    className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[var(--text)] border border-[var(--border)] px-3.5 py-1.5 rounded-xl hover:border-[var(--gold)] hover:text-[var(--gold)] transition-colors cursor-pointer font-bold active:scale-95"
                  >
                    <RotateCcw size={11} /> {t("account.orders.reorder", "Reorder")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTrackingOrderId(order.id);
                    }}
                    className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[var(--gold)] border border-[var(--gold)]/30 px-3.5 py-1.5 rounded-xl hover:bg-[var(--gold)]/10 transition-colors cursor-pointer font-bold active:scale-95"
                  >
                    <Eye size={11} /> {t("account.orders.track", "Track")}
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-10 border border-dashed border-[var(--border)] rounded-2xl text-xs text-[var(--muted)] select-none">
            {orders.length === 0
              ? t("account.orders.empty", "No orders yet — your future purchases and their live tracking will appear here.")
              : t("account.orders.noMatches", "No matching orders found.")}
          </div>
        )}
      </div>
    </div>
  );
}
