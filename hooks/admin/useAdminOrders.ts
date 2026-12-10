"use client";

import { useMemo, useState } from "react";

import { useProducts } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";

import type {
  AdminOrder
} from "@/types/admin";

export function useAdminOrders({ initialOrders }: { initialOrders: AdminOrder[] }) {

  const { products } = useProducts();
  const { showToast, showConfirm } = useFeedback();

  const [orders, setOrders] = useState<AdminOrder[]>(initialOrders);

  // ----- Sales analytics -----
  // Item titles are only available as a comma-separated string on the order
  // row, so category totals are derived by matching titles against the
  // catalog and parsing the `×N` quantity marker.
  const salesAnalytics = useMemo(() => {
    const last7Days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      d.setHours(0, 0, 0, 0);
      return d;
    });

    const formattedDays = last7Days.map(d => d.toLocaleDateString("en-US", { month: "short", day: "numeric" }));

    const dailyRevenue = last7Days.map(day => {
      const dayOrders = orders.filter(o => {
        if (!o.date) return false;
        const orderDate = new Date(o.date);
        orderDate.setHours(0, 0, 0, 0);
        return orderDate.getTime() === day.getTime();
      });
      return dayOrders.reduce((sum, o) => sum + o.total, 0);
    });

    const categoryCounts: Record<string, number> = {};
    let totalParsedItems = 0;

    orders.forEach(o => {
      if (!o.items) return;
      const itemsList = o.items.split(",").map(i => i.trim());
      itemsList.forEach(itemStr => {
        const matchedProduct = products.find(p => itemStr.toLowerCase().includes(p.title.toLowerCase()));
        const cat = matchedProduct ? matchedProduct.category : "General Reserve";
        const qtyMatch = itemStr.match(/×\s*(\d+)/);
        const qty = qtyMatch ? parseInt(qtyMatch[1], 10) : 1;

        categoryCounts[cat] = (categoryCounts[cat] || 0) + qty;
        totalParsedItems += qty;
      });
    });

    const categoryDistribution = Object.entries(categoryCounts).map(([name, count]) => ({
      name,
      count,
      percentage: totalParsedItems > 0 ? Math.round((count / totalParsedItems) * 100) : 0
    }));

    return {
      dates: formattedDays,
      revenue: dailyRevenue,
      // Floor the y-axis at 100 so empty days don't flatten the chart.
      maxRevenue: Math.max(...dailyRevenue, 100),
      categories: categoryDistribution.slice(0, 4)
    };
  }, [orders, products]);

  const totalRevenue = useMemo(() => {
    return orders.reduce((sum, o) => sum + o.total, 0);
  }, [orders]);

  const activeOrders = useMemo(() => {
    return orders.filter(o => o.status !== "Delivered").length;
  }, [orders]);

  // ----- Orders: status progression & deletion -----
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<AdminOrder | null>(null);

  // Cycles through the fulfillment states. Persisted optimistically — the
  // row updates only after the PATCH succeeds.
  const progressOrderStatus = async (orderId: string) => {
    const currentOrder = orders.find(o => o.id === orderId);
    if (!currentOrder) return;

    const statusCycle: Record<AdminOrder["status"], AdminOrder["status"]> = {
      "Ordered": "Processing", "Processing": "Shipped", "Shipped": "Delivered", "Delivered": "Ordered"
    };
    const nextStatus = statusCycle[currentOrder.status] || "Ordered";

    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (response.ok) {
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: nextStatus } : o));
        showToast(`Order status updated to ${nextStatus}`, "success");
      } else {
        showToast("Failed to update status in database.", "error");
      }
    } catch {
      showToast("Something went wrong.", "error");
    }
  };

  const deleteOrder = (orderId: string) => {
    showConfirm({
      title: "Delete Order Record",
      message: `Are you sure you want to permanently delete order #${orderId} from database?`,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/orders/${orderId}`, { method: "DELETE" });
          if (res.ok) {
            setOrders(prev => prev.filter(o => o.id !== orderId));
            showToast("Order removed from database.", "success");
            if (selectedOrderDetails?.id === orderId) setSelectedOrderDetails(null);
          }
        } catch {
          showToast("Failed to delete order.", "error");
        }
      }
    });
  };

  return {
    orders,
    setOrders,
    selectedOrderDetails,
    setSelectedOrderDetails,
    salesAnalytics,
    totalRevenue,
    activeOrders,
    progressOrderStatus,
    deleteOrder,
    products,
    showToast,
    showConfirm,
  };
}
