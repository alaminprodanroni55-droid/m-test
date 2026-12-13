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
    activeOrders,
    progressOrderStatus,
    deleteOrder,
    products,
    showToast,
    showConfirm,
  };
}
