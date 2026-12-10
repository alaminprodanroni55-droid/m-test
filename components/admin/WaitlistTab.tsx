// components/admin/WaitlistTab.tsx
// This client component provides an administrative interface for managing the
// product waitlist. It displays all subscribers who have signed up for
// out‑of‑stock products, shows demand ranking by product, and allows admins
// to manually send restock notification emails to individual subscribers.
// The component also includes search and status filtering functionality.

"use client";

import { useState, useEffect, useMemo } from "react";
import { Flame, Bell, Trash2, Search } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";
import type { Product } from "@/types/ecommerce";

import AdminEmptyState from "@/components/admin/AdminEmptyState";

interface WaitlistEntry {
  id: string;
  productId: number;
  email: string;
  variant?: string | null;
  size?: string | null;
  status: "Pending" | "Notified" | string;
  date: string;
}

interface WaitlistTabProps {
  products: Product[];
}

export default function WaitlistTab({ products = [] }: WaitlistTabProps) {
  const { showToast, showConfirm } = useFeedback();
  const [entries, setEntries] = useState<WaitlistEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | "Pending" | "Notified">("All");
  const [isDispatching, setIsDispatching] = useState<string | null>(null);

  const fetchWaitlist = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/waitlist");
      if (res.ok) {
        const data = await res.json();
        setEntries(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchWaitlist();
  }, []);

  // Computes demand ranking per product based on the number of pending entries.
  const demandRanking = useMemo(() => {
    const map = new Map<number, { count: number; pendingCount: number }>();
    entries.forEach((entry) => {
      const pId = entry.productId;
      if (!map.has(pId)) {
        map.set(pId, { count: 0, pendingCount: 0 });
      }
      const item = map.get(pId)!;
      item.count += 1;
      if (entry.status === "Pending") item.pendingCount += 1;
    });

    return Array.from(map.entries())
      .map(([productId, stats]) => ({
        productId,
        product: products.find((p) => p.id === productId),
        totalDemand: stats.count,
        pendingDemand: stats.pendingCount,
      }))
      .sort((a, b) => b.pendingDemand - a.pendingDemand);
  }, [entries, products]);

  // Filters the entries based on status and search query.
  const filteredEntries = useMemo(() => {
    let list = [...entries];

    if (statusFilter !== "All") {
      list = list.filter((e) => e.status === statusFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((e) => {
        const matchedProduct = products.find((p) => p.id === e.productId);
        const titleMatch = matchedProduct ? matchedProduct.title.toLowerCase().includes(q) : false;
        return e.email.toLowerCase().includes(q) || titleMatch || (e.variant && e.variant.toLowerCase().includes(q));
      });
    }

    return list;
  }, [entries, statusFilter, searchQuery, products]);

  const handleDeleteEntry = (id: string) => {
    showConfirm({
      title: "Delete Waitlist Entry",
      message: "Are you sure you want to remove this subscriber from the waitlist?",
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/waitlist?id=${id}`, { method: "DELETE" });
          if (res.ok) {
            setEntries((prev) => prev.filter((e) => e.id !== id));
            showToast("Subscriber removed from waitlist.", "info");
          }
        } catch (_e) {
          showToast("Failed to delete entry.", "error");
        }
      },
    });
  };

  // Manually triggers a restock notification email for a single subscriber.
  const handleManualNotify = async (entry: WaitlistEntry) => {
    const matchedProduct = products.find((p) => p.id === entry.productId);
    if (!matchedProduct) return;

    setIsDispatching(entry.id);
    showToast(`Sending notification email to ${entry.email}...`, "info");

    try {
      const res = await fetch("/api/waitlist", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: entry.id }),
      });

      if (res.ok) {
        setEntries((prev) =>
          prev.map((e) => (e.id === entry.id ? { ...e, status: "Notified" } : e))
        );
        showToast(`Restock alert email dispatched to ${entry.email}!`, "success");
      } else {
        showToast("Failed to dispatch email.", "error");
      }
    } catch (_e) {
      showToast("Dispatch connection error.", "error");
    } finally {
      setIsDispatching(null);
    }
  };

  const pendingCountTotal = entries.filter((e) => e.status === "Pending").length;
  const notifiedCountTotal = entries.filter((e) => e.status === "Notified").length;

  return (
    <div className="space-y-6 font-sans text-left animate-fadein select-none">
      {/* Top Header Summary */}
      <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)]/40 pb-4 mb-6">
          <div>
            <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5">
              Customer Demand Insights
            </span>
            <h3 className="font-serif text-lg text-[var(--text)] font-semibold flex items-center gap-2">
              <Bell size={18} className="text-[var(--gold)] animate-pulse" />
              Priority Waitlist &amp; Back-In-Stock Manager
            </h3>
            <p className="text-xs text-[var(--muted)] font-light mt-1">
              Track customer demand for out‑of‑stock products and send manual email
              notifications with one click.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchWaitlist}
            className="px-4 py-2 border border-[var(--border)] hover:border-[var(--gold)] text-[var(--text)] text-[9px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer shrink-0"
          >
            🔄 Refresh Registry
          </button>
        </div>

        {/* Summary Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-left">
          <div className="p-4 bg-[var(--bg)] border border-[var(--border)] rounded-2xl space-y-1">
            <span className="text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold block">Total Waitlist Requests</span>
            <span className="font-serif text-2xl font-bold text-[var(--text)]">{entries.length}</span>
            <span className="text-[8px] text-[var(--gold)] block font-mono">Captured Emails</span>
          </div>

          <div className="p-4 bg-[var(--bg)] border border-amber-500/30 rounded-2xl space-y-1">
            <span className="text-[8px] uppercase tracking-wider text-amber-600 font-bold block">Pending Notifications</span>
            <span className="font-serif text-2xl font-bold text-amber-600">{pendingCountTotal}</span>
            <span className="text-[8px] text-[var(--muted)] block font-mono">Awaiting Restock</span>
          </div>

          <div className="p-4 bg-[var(--bg)] border border-green-500/30 rounded-2xl space-y-1">
            <span className="text-[8px] uppercase tracking-wider text-green-600 font-bold block">Notified Patrons</span>
            <span className="font-serif text-2xl font-bold text-green-600">{notifiedCountTotal}</span>
            <span className="text-[8px] text-[var(--muted)] block font-mono">Emails Dispatched</span>
          </div>

          <div className="p-4 bg-[var(--bg)] border border-[var(--border)] rounded-2xl space-y-1">
            <span className="text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold block">Highest Demanded Item</span>
            <span className="font-serif text-sm font-bold text-[var(--text)] truncate block">
              {demandRanking[0]?.product?.title || "N/A"}
            </span>
            <span className="text-[8px] text-[var(--gold)] block font-mono font-bold">
              {demandRanking[0] ? `${demandRanking[0].pendingDemand} Waiting Patrons` : "No pending demand"}
            </span>
          </div>
        </div>
      </div>

      {/* Demand Ranking Cards */}
      {demandRanking.length > 0 && (
        <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border)]/40 pb-3">
            <div className="flex items-center gap-2">
              <Flame size={16} className="text-amber-500 animate-pulse" />
              <span className="font-serif text-sm font-bold text-[var(--text)]">
                Top Out‑Of‑Stock Products Demand Ranking
              </span>
            </div>
            <span className="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold font-mono">
              High Conversion Potential
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {demandRanking.slice(0, 3).map((item, idx) => {
              if (!item.product) return null;

              return (
                <div key={item.productId} className="p-3.5 border border-[var(--border)] bg-[var(--bg)]/40 rounded-2xl flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-[var(--gold)]/15 text-[var(--gold)] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="relative w-9 h-11 rounded-lg overflow-hidden border border-[var(--border)] bg-black shrink-0">
                      <img loading="lazy" decoding="async" src={item.product.image} alt={item.product.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="space-y-0.5 min-w-0 text-left">
                      <h4 className="font-serif text-xs font-bold text-[var(--text)] truncate">{item.product.title}</h4>
                      <span className="text-[9px] text-amber-600 font-mono font-bold block">
                        {item.pendingDemand} Waiting Patrons
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Waitlist Subscribers Table */}
      <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm">
        <div className="p-6 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative w-full sm:max-w-md">
            <input
              type="text"
              placeholder="Search by email, product or variant..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 pl-9 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
            />
            <Search size={13} className="absolute left-3 top-3 text-[var(--muted)]" />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(["All", "Pending", "Notified"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-[8.5px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  statusFilter === st
                    ? "bg-[var(--gold)] text-black font-black shadow-sm"
                    : "bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--text)] border border-[var(--border)]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="py-20 text-center text-xs text-[var(--gold)] font-bold uppercase tracking-widest animate-pulse">
            Retrieving waitlist subscribers...
          </div>
        ) : filteredEntries.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--gold)] uppercase tracking-widest font-semibold bg-[var(--bg)]/30">
                  <th className="py-4 px-6">Subscriber Email</th>
                  <th className="py-4 px-6">Target Product</th>
                  <th className="py-4 px-6 text-center">Color / Size</th>
                  <th className="py-4 px-6 text-center">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]/60 font-light">
                {filteredEntries.map((entry) => {
                  const matchedProduct = products.find((p) => p.id === entry.productId);

                  return (
                    <tr key={entry.id} className="hover:bg-[var(--bg)]/10 transition-colors">
                      <td className="py-4 px-6 font-mono text-xs font-bold text-[var(--text)]">
                        {entry.email}
                      </td>

                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {matchedProduct?.image && (
                            <div className="relative w-8 h-10 rounded overflow-hidden border border-[var(--border)] bg-black shrink-0">
                              <img loading="lazy" decoding="async" src={matchedProduct.image} alt="Product" className="w-full h-full object-cover" />
                            </div>
                          )}
                          <span className="font-serif text-xs font-bold text-[var(--text)] truncate max-w-[160px]">
                            {matchedProduct ? matchedProduct.title : `#ID ${entry.productId}`}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-6 text-center font-mono text-[10px] text-[var(--gold)]">
                        {entry.variant || "Default"} · {entry.size || "Standard"}
                      </td>

                      <td className="py-4 px-6 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full border text-[8px] font-bold uppercase tracking-wider ${
                          entry.status === "Notified"
                            ? "bg-green-500/10 text-green-600 border-green-500/30"
                            : "bg-amber-500/10 text-amber-600 border-amber-500/30 animate-pulse"
                        }`}>
                          {entry.status}
                        </span>
                      </td>

                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {entry.status === "Pending" && (
                            <button
                              type="button"
                              onClick={() => handleManualNotify(entry)}
                              disabled={isDispatching === entry.id}
                              className="px-3 py-1 bg-[var(--gold)] hover:bg-white text-black font-bold text-[8.5px] uppercase tracking-wider rounded-lg transition-all shrink-0 cursor-pointer"
                            >
                              {isDispatching === entry.id ? "Sending..." : "Send Restock Email"}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDeleteEntry(entry.id)}
                            className="p-1.5 border border-red-500/20 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                            title="Delete Subscriber"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
<AdminEmptyState
            icon={Bell}
            title="No waitlist subscribers yet"
            description="When a product goes out of stock, interested patrons can join the waitlist and will be listed here."
          />
        )}
      </div>
    </div>
  );
}
