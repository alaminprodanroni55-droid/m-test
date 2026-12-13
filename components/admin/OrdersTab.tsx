// components/admin/OrdersTab.tsx
// This client component provides the administrative interface for managing
// orders. It includes search, filtering (by status and payment method),
// sorting, pagination, bulk status updates, bulk deletion, CSV export,
// and inline order editing. Each order row displays key information and
// actions to view the invoice/parcel slip, progress the order status,
// or delete the order. The component integrates with the Orders API
// and supports real-time updates via state management.

"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Search, Download, Trash2, Eye, CheckSquare, Square, ShoppingBag } from "lucide-react";
import { useProducts } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";
import type { AdminOrder } from "@/types/admin";
import { parseOrderDetails } from "@/lib/orderParser";

type OrderSortOption = "newest" | "oldest" | "highest" | "lowest";
type OrderStatusType = "Ordered" | "Processing" | "Shipped" | "Delivered" | "Cancelled" | "Refunded";

const csvCell = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;

const safeTimestamp = (value: string) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? 0 : d.getTime();
};

interface OrdersTabProps {
  deleteOrder: (orderId: string) => void;
  getStatusColor: (status: AdminOrder["status"]) => string;
  orders: AdminOrder[];
  progressOrderStatus: (orderId: string) => void;
  setSelectedOrderDetails: (order: AdminOrder | null) => void;
  setOrders?: React.Dispatch<React.SetStateAction<AdminOrder[]>>;
}

export default function OrdersTab({
  deleteOrder,
  getStatusColor,
  orders = [],
  progressOrderStatus,
  setSelectedOrderDetails,
  setOrders,
}: OrdersTabProps) {
  const { products, storeSettings } = useProducts();
  const { showToast, showConfirm } = useFeedback();
  const currency = storeSettings?.currencySymbol || "$";

  // Filter, sort, and pagination states.
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [paymentFilter, setPaymentFilter] = useState<string>("All");
  const [sortBy, setSortBy] = useState<OrderSortOption>("newest");
  
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);

  // Compute counts for each status to display in the filter tabs.
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      All: orders.length,
      Ordered: 0,
      Processing: 0,
      Shipped: 0,
      Delivered: 0,
      Cancelled: 0,
    };

    orders.forEach((o) => {
      const st = o.status;
      if (counts[st] !== undefined) {
        counts[st]++;
      } else if (o.status === "Cancelled" || o.status === "Refunded") {
        counts.Cancelled++;
      }
    });

    return counts;
  }, [orders]);

  // Resolve each order's payment method once so the payment filter matches
  // on the parsed method name instead of raw substring guesses over the
  // whole item string (a product named "Gift Card" is not a card payment).
  const paymentMethodByOrder = useMemo(() => {
    const map: Record<string, string> = {};
    orders.forEach((o) => {
      map[o.id] = parseOrderDetails(o.items || "", products).paymentMethodName.toLowerCase();
    });
    return map;
  }, [orders, products]);

  // Apply search, status, payment, and sorting filters to the orders list.
  const filteredOrders = useMemo(() => {
    let list = [...orders];

    if (statusFilter !== "All") {
      if (statusFilter === "Cancelled") {
        list = list.filter((o) => o.status === "Cancelled" || o.status === "Refunded");
      } else {
        list = list.filter((o) => o.status === statusFilter);
      }
    }

    if (paymentFilter !== "All") {
      list = list.filter((o) => {
        const method = paymentMethodByOrder[o.id] || "standard checkout";
        if (paymentFilter === "card") return method.includes("stripe") || method.includes("card");
        if (paymentFilter === "paypal") return method.includes("paypal");
        if (paymentFilter === "mfs") return method.includes("mobile banking") || method.includes("bkash") || method.includes("nagad");
        if (paymentFilter === "bank") return method.includes("bank");
        if (paymentFilter === "cod") return method.includes("cash on delivery") || method === "standard checkout";
        if (paymentFilter === "emi") return method.includes("emi");
        return true;
      });
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((o) => {
        return (
          o.id.toLowerCase().includes(q) ||
          o.patronName.toLowerCase().includes(q) ||
          o.email.toLowerCase().includes(q) ||
          (o.phone && o.phone.toLowerCase().includes(q)) ||
          (o.city && o.city.toLowerCase().includes(q)) ||
          (o.items && o.items.toLowerCase().includes(q))
        );
      });
    }

    if (sortBy === "newest") {
      list.sort((a, b) => safeTimestamp(b.date) - safeTimestamp(a.date));
    } else if (sortBy === "oldest") {
      list.sort((a, b) => safeTimestamp(a.date) - safeTimestamp(b.date));
    } else if (sortBy === "highest") {
      list.sort((a, b) => (Number(b.total) || 0) - (Number(a.total) || 0));
    } else if (sortBy === "lowest") {
      list.sort((a, b) => (Number(a.total) || 0) - (Number(b.total) || 0));
    }

    return list;
  }, [orders, statusFilter, paymentFilter, searchQuery, sortBy, paymentMethodByOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / itemsPerPage));
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredOrders.slice(start, start + itemsPerPage);
  }, [filteredOrders, currentPage, itemsPerPage]);

  // Deselect hidden rows whenever the visible list changes, and clamp the
  // page when the filtered list shrinks below the current page.
  useEffect(() => {
    setSelectedOrderIds([]);
  }, [statusFilter, paymentFilter, searchQuery]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const pageWindow = useMemo(() => {
    const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
    const end = Math.min(totalPages, start + 4);
    const pages: number[] = [];
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }, [currentPage, totalPages]);

  // Toggle selection of a single order.
  const toggleSelectOrder = (id: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // Toggle selection of all orders on the current page.
  const toggleSelectAllOnPage = () => {
    const pageIds = paginatedOrders.map((o) => o.id);
    const allSelected = pageIds.every((id) => selectedOrderIds.includes(id));

    if (allSelected) {
      setSelectedOrderIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedOrderIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  // Bulk update the status of selected orders.
  const handleBulkStatusChange = async (targetStatus: OrderStatusType) => {
    if (selectedOrderIds.length === 0) return;

    setIsBulkUpdating(true);
    showToast(`Updating ${selectedOrderIds.length} order(s) to ${targetStatus}...`, "info");

    try {
      const results = await Promise.all(
        selectedOrderIds.map((id) =>
          fetch(`/api/orders/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: targetStatus }),
          }).then((res) => ({ id, ok: res.ok }))
        )
      );

      // Only rows whose PATCH actually succeeded are mirrored locally,
      // so a silent server failure can never fake a success state.
      const succeededIds = results.filter((r) => r.ok).map((r) => r.id);
      const failedCount = selectedOrderIds.length - succeededIds.length;

      if (succeededIds.length > 0 && setOrders) {
        setOrders((prev) =>
          prev.map((o) =>
            succeededIds.includes(o.id) ? { ...o, status: targetStatus } : o
          )
        );
      }

      if (failedCount === 0) {
        showToast(`Successfully marked ${succeededIds.length} order(s) as ${targetStatus}!`, "success");
        setSelectedOrderIds([]);
      } else if (succeededIds.length > 0) {
        showToast(`${succeededIds.length} updated, ${failedCount} failed. The failed order(s) are still selected.`, "error");
        setSelectedOrderIds(succeededIds.length > 0 ? selectedOrderIds.filter((id) => !succeededIds.includes(id)) : selectedOrderIds);
      } else {
        showToast("Failed to update the selected orders.", "error");
      }
    } catch {
      showToast("Failed to update some orders.", "error");
    } finally {
      setIsBulkUpdating(false);
    }
  };

  // Bulk delete selected orders after confirmation.
  const handleBulkDelete = () => {
    if (selectedOrderIds.length === 0) return;

    showConfirm({
      title: "Bulk Delete Orders",
      message: `Are you sure you want to permanently delete ${selectedOrderIds.length} selected order(s) from database?`,
      onConfirm: async () => {
        setIsBulkUpdating(true);
        try {
          const results = await Promise.all(
            selectedOrderIds.map((id) =>
              fetch(`/api/orders/${id}`, { method: "DELETE" }).then((res) => ({ id, ok: res.ok }))
            )
          );

          const deletedIds = results.filter((r) => r.ok).map((r) => r.id);
          const failedCount = selectedOrderIds.length - deletedIds.length;

          if (deletedIds.length > 0 && setOrders) {
            setOrders((prev) => prev.filter((o) => !deletedIds.includes(o.id)));
          }

          if (failedCount === 0) {
            showToast(`Deleted ${deletedIds.length} order(s).`, "info");
            setSelectedOrderIds([]);
          } else if (deletedIds.length > 0) {
            showToast(`${deletedIds.length} deleted, ${failedCount} failed to delete.`, "error");
            setSelectedOrderIds(selectedOrderIds.filter((id) => !deletedIds.includes(id)));
          } else {
            showToast("Failed to delete the selected orders.", "error");
          }
        } catch {
          showToast("Failed to delete orders.", "error");
        } finally {
          setIsBulkUpdating(false);
        }
      },
    });
  };

  // Export the current filtered list to a CSV file.
  const handleExportCSV = () => {
    if (filteredOrders.length === 0) {
      showToast("No orders available to export.", "error");
      return;
    }

    const headers = [
      "Order ID", "Customer Name", "Email", "Phone", 
      "Street Address", "City", "Postcode", "Fulfillment Status", 
      "Total Amount", "Items Details", "Order Date"
    ];

    const rows = filteredOrders.map((o) => [
      csvCell(o.id),
      csvCell(o.patronName || ""),
      csvCell(o.email || ""),
      csvCell(o.phone || ""),
      csvCell(o.address || ""),
      csvCell(o.city || ""),
      csvCell(o.postcode || ""),
      csvCell(o.status || "Ordered"),
      csvCell(o.total),
      csvCell(o.items || ""),
      csvCell(o.date),
    ]);

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `maison-orders-export-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    showToast(`Exported ${filteredOrders.length} order(s) to CSV!`, "success");
  };

  // Update a single order's status via the inline dropdown. Destructive
  // targets (Cancelled / Refunded) ask for confirmation first because they
  // immediately change revenue analytics.
  const handleInlineStatusChange = (orderId: string, newStatus: string) => {
    const apply = async () => {
      try {
        const res = await fetch(`/api/orders/${orderId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: newStatus }),
        });

        if (res.ok) {
          if (setOrders) {
            setOrders((prev) =>
              prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
            );
          }
          showToast(`Order #${orderId} status changed to ${newStatus}`, "success");
        } else {
          showToast(`Failed to update order #${orderId} in database.`, "error");
        }
      } catch {
        showToast("Failed to update status.", "error");
      }
    };

    if (newStatus === "Cancelled" || newStatus === "Refunded") {
      showConfirm({
        title: `Mark Order ${newStatus}`,
        message: `Mark order #${orderId} as ${newStatus}? This affects revenue analytics.`,
        onConfirm: apply,
      });
      return;
    }

    void apply();
  };

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm animate-fadein font-sans text-left select-none">
      {/* Header with export button */}
      <div className="p-6 border-b border-[var(--border)]/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5">
            Logistics &amp; Customer Transactions Hub
          </span>
          <h3 className="font-serif text-lg text-[var(--text)] font-semibold flex items-center gap-2">
            <ShoppingBag size={18} className="text-[var(--gold)]" />
            Direct Order Directory &amp; Fulfillment Pipeline
          </h3>
          <p className="text-xs text-[var(--muted)] font-light mt-0.5">
            Search, filter, bulk process orders, and generate courier parcel slips or invoices with one click.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          className="px-4 py-2.5 bg-[var(--bg)] hover:bg-[var(--gold)] text-[var(--text)] hover:text-black border border-[var(--border)] hover:border-[var(--gold)] text-[9px] font-bold uppercase tracking-wider rounded-xl transition-all flex items-center gap-1.5 shrink-0 shadow-sm active:scale-95 cursor-pointer"
        >
          <Download size={13} /> Export Filtered CSV ({filteredOrders.length})
        </button>
      </div>

      {/* Status filter tabs with counts */}
      <div className="p-4 bg-[var(--bg)]/40 border-b border-[var(--border)]/40 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {[
          { id: "All", label: "All Orders", count: statusCounts.All },
          { id: "Ordered", label: "Ordered", count: statusCounts.Ordered },
          { id: "Processing", label: "Processing", count: statusCounts.Processing },
          { id: "Shipped", label: "Shipped", count: statusCounts.Shipped },
          { id: "Delivered", label: "Delivered", count: statusCounts.Delivered },
          { id: "Cancelled", label: "Cancelled / Refunded", count: statusCounts.Cancelled },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setStatusFilter(tab.id);
              setCurrentPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-[9px] uppercase font-bold tracking-wider transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 active:scale-95 ${
              statusFilter === tab.id
                ? "bg-[var(--gold)] text-black font-black shadow-sm scale-105"
                : "bg-[var(--card-bg)] text-[var(--text)]/70 hover:text-[var(--gold)] border border-[var(--border)]"
            }`}
          >
            <span>{tab.label}</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[8px] font-mono ${
              statusFilter === tab.id ? "bg-black/20 text-black font-bold" : "bg-[var(--bg)] text-[var(--muted)]"
            }`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Search and filter controls */}
      <div className="p-4 bg-[var(--bg)]/20 border-b border-[var(--border)]/40 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
        <div className="relative w-full lg:max-w-md">
          <input
            type="text"
            placeholder="Search by Order ID, Name, Email, Phone, City, TrxID..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 pl-9 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-light"
          />
          <Search size={13} className="absolute left-3 top-3 text-[var(--muted)]" />
        </div>

        <div className="flex items-center gap-2.5 flex-wrap justify-end">
          <select
            value={paymentFilter}
            onChange={(e) => {
              setPaymentFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-[10px] text-[var(--text)] font-semibold focus:outline-none focus:border-[var(--gold)] cursor-pointer"
          >
            <option value="All">All Payment Methods</option>
            <option value="card">Stripe Card</option>
            <option value="paypal">PayPal</option>
            <option value="mfs">bKash / Nagad / MFS</option>
            <option value="bank">Bank Wire</option>
            <option value="cod">Cash on Delivery (COD)</option>
            <option value="emi">EMI Plans</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as OrderSortOption)}
            className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-[10px] text-[var(--text)] font-semibold focus:outline-none focus:border-[var(--gold)] cursor-pointer"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="highest">Highest Amount</option>
            <option value="lowest">Lowest Amount</option>
          </select>

          <select
            value={itemsPerPage}
            onChange={(e) => {
              setItemsPerPage(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-2.5 py-2 text-[10px] text-[var(--text)] font-mono font-bold focus:outline-none cursor-pointer"
          >
            <option value={10}>10 / page</option>
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
          </select>
        </div>
      </div>

      {/* Bulk action bar for selected orders */}
      {selectedOrderIds.length > 0 && (
        <div className="p-3 bg-[var(--gold)]/10 border-b border-[var(--gold)]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs animate-fadein">
          <div className="flex items-center gap-2 font-bold text-[var(--gold)]">
            <CheckSquare size={16} />
            <span>{selectedOrderIds.length} order(s) selected</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[8.5px] uppercase font-bold text-[var(--muted)]">Bulk Actions:</span>
            
            <button
              type="button"
              disabled={isBulkUpdating}
              onClick={() => handleBulkStatusChange("Processing")}
              className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500 text-amber-800 dark:text-amber-300 hover:text-black text-[8px] font-bold uppercase tracking-wider rounded-lg border border-amber-500/30 transition-all cursor-pointer"
            >
              Mark Processing
            </button>

            <button
              type="button"
              disabled={isBulkUpdating}
              onClick={() => handleBulkStatusChange("Shipped")}
              className="px-2.5 py-1 bg-blue-500/20 hover:bg-blue-500 text-blue-800 dark:text-blue-300 hover:text-white text-[8px] font-bold uppercase tracking-wider rounded-lg border border-blue-500/30 transition-all cursor-pointer"
            >
              Mark Shipped
            </button>

            <button
              type="button"
              disabled={isBulkUpdating}
              onClick={() => handleBulkStatusChange("Delivered")}
              className="px-2.5 py-1 bg-green-500/20 hover:bg-green-500 text-green-800 dark:text-green-300 hover:text-white text-[8px] font-bold uppercase tracking-wider rounded-lg border border-green-500/30 transition-all cursor-pointer"
            >
              Mark Delivered
            </button>

            <button
              type="button"
              disabled={isBulkUpdating}
              onClick={handleBulkDelete}
              className="px-2.5 py-1 bg-red-500/20 hover:bg-red-500 text-red-500 hover:text-white text-[8px] font-bold uppercase tracking-wider rounded-lg border border-red-500/30 transition-all cursor-pointer ml-1"
            >
              <Trash2 size={10} className="inline mr-0.5" /> Delete Selected
            </button>
          </div>
        </div>
      )}

      {/* Orders table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] text-[var(--gold)] uppercase tracking-widest font-semibold bg-[var(--bg)]/40 text-[9px]">
              <th className="py-4 px-4 w-10 text-center">
                <button
                  type="button"
                  onClick={toggleSelectAllOnPage}
                  className="cursor-pointer text-[var(--gold)]"
                >
                  {paginatedOrders.length > 0 && paginatedOrders.every((o) => selectedOrderIds.includes(o.id)) ? (
                    <CheckSquare size={15} />
                  ) : (
                    <Square size={15} />
                  )}
                </button>
              </th>
              <th className="py-4 px-4">Order ID &amp; Date</th>
              <th className="py-4 px-4">Customer Details</th>
              <th className="py-4 px-4">Destination</th>
              <th className="py-4 px-4">Items &amp; Payment</th>
              <th className="py-4 px-4 text-center">Fulfillment Status</th>
              <th className="py-4 px-4 text-right">Order Total</th>
              <th className="py-4 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]/40 font-light">
            {paginatedOrders.length > 0 ? (
              paginatedOrders.map((o: AdminOrder) => {
                const isSelected = selectedOrderIds.includes(o.id);
                const { parsedList, paymentMethodName } = parseOrderDetails(o.items, products);

                return (
                  <tr 
                    key={o.id} 
                    className={`hover:bg-[var(--bg)]/30 transition-colors ${
                      isSelected ? "bg-[var(--gold)]/5" : ""
                    }`}
                  >
                    <td className="py-4 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => toggleSelectOrder(o.id)}
                        className="cursor-pointer text-[var(--gold)]"
                      >
                        {isSelected ? <CheckSquare size={15} /> : <Square size={15} />}
                      </button>
                    </td>

                    <td className="py-4 px-4 font-mono">
                      <button
                        type="button"
                        onClick={() => setSelectedOrderDetails(o)}
                        className="font-bold text-sm text-[var(--gold)] hover:underline block text-left"
                      >
                        #{o.id}
                      </button>
                      <span className="text-[9px] text-[var(--muted)] block mt-0.5">
                        {new Date(o.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} · {new Date(o.date).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true })}
                      </span>
                    </td>

                    <td className="py-4 px-4">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-semibold text-[var(--text)] text-xs">{o.patronName}</span>
                        <span className="text-[10px] text-[var(--muted)] font-mono truncate max-w-[130px]">{o.email}</span>
                      </div>
                    </td>

                    <td className="py-4 px-4 text-[10px]">
                      <span className="font-semibold text-[var(--text)] block">{o.city || "Standard Area"}</span>
                      {o.phone && (
                        <span className="text-[var(--gold)] font-mono block mt-0.5">{o.phone}</span>
                      )}
                    </td>

                    <td className="py-4 px-4 text-[10px]">
                      <span className="text-[var(--text)] font-semibold block truncate max-w-[140px]">
                        {parsedList.length} Item(s): {parsedList.map(i => i.title).join(", ")}
                      </span>
                      <span className="text-[8.5px] uppercase tracking-wider text-[var(--muted)] font-mono block mt-0.5 font-bold">
                        💳 {paymentMethodName}
                      </span>
                    </td>

                    <td className="py-4 px-4 text-center">
                      <select
                        value={o.status}
                        onChange={(e) => handleInlineStatusChange(o.id, e.target.value)}
                        className={`px-2 py-1 rounded-full border text-[8.5px] uppercase font-bold tracking-wider cursor-pointer bg-transparent focus:outline-none ${getStatusColor(o.status)}`}
                      >
                        <option value="Ordered" className="bg-[var(--card-bg)] text-[var(--text)]">Ordered</option>
                        <option value="Processing" className="bg-[var(--card-bg)] text-[var(--text)]">Processing</option>
                        <option value="Shipped" className="bg-[var(--card-bg)] text-[var(--text)]">Shipped</option>
                        <option value="Delivered" className="bg-[var(--card-bg)] text-[var(--text)]">Delivered</option>
                        <option value="Cancelled" className="bg-[var(--card-bg)] text-[var(--text)]">Cancelled</option>
                        <option value="Refunded" className="bg-[var(--card-bg)] text-[var(--text)]">Refunded</option>
                      </select>
                    </td>

                    <td className="py-4 px-4 text-right font-serif font-bold text-sm text-[var(--text)]">
                      {currency}{Number(o.total || 0).toLocaleString()}
                    </td>

                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedOrderDetails(o)}
                          className="px-2.5 py-1.5 border border-[var(--border)] hover:border-[var(--gold)] text-[var(--text)] hover:text-[var(--gold)] text-[9px] uppercase tracking-wider font-bold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1 shadow-sm active:scale-95"
                          title="View Printable Invoice & Parcel Slip"
                        >
                          <Eye size={11} /> Invoice
                        </button>
                        
                        <button
                          type="button"
                          onClick={() => progressOrderStatus(o.id)}
                          className="px-2.5 py-1.5 border border-[var(--gold)]/30 hover:bg-[var(--gold)]/10 text-[var(--gold)] text-[9px] uppercase tracking-wider font-bold rounded-lg transition-colors active:scale-95 cursor-pointer"
                          title="Progress to Next Status"
                        >
                          Next ➔
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteOrder(o.id)}
                          className="p-1.5 text-red-500 hover:bg-red-500/10 border border-red-500/20 rounded-lg transition-colors cursor-pointer active:scale-95"
                          title="Delete Order"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={8} className="text-center py-16 text-xs text-[var(--muted)] font-light">
                  No orders found matching your search or filter criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination controls */}
      {totalPages > 1 && (
        <div className="p-4 border-t border-[var(--border)]/40 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-[9px] text-[var(--muted)] font-mono uppercase tracking-wider">
            Page {currentPage} of {totalPages} &middot; {filteredOrders.length} order(s)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--gold)] text-[9px] uppercase font-bold tracking-wider rounded-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-95"
            >
              &larr; Prev
            </button>
            {pageWindow.map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`w-8 py-1.5 text-[10px] font-mono font-bold rounded-lg border transition-all cursor-pointer active:scale-95 ${
                  page === currentPage
                    ? "bg-[var(--gold)] text-black border-[var(--gold)]"
                    : "bg-[var(--bg)] border-[var(--border)] text-[var(--muted)] hover:border-[var(--gold)] hover:text-[var(--gold)]"
                }`}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--gold)] text-[9px] uppercase font-bold tracking-wider rounded-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-95"
            >
              Next &rarr;
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
