"use client";

import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";
import { useStableCallback } from "@/hooks/useStableCallback";

import type {
  AdminContactMessage
} from "@/types/admin";

export function useAdminInquiries({ active }: { active: boolean }) {

  const { showToast, showConfirm } = useFeedback();

  // ----- Inquiries -----
  const [inquiries, setInquiries] = useState<AdminContactMessage[]>([]);
  const [isLoadingInquiries, setIsLoadingInquiries] = useState(false);
  const [selectedInquiry, setSelectedInquiry] = useState<AdminContactMessage | null>(null);

  const fetchInquiries = useStableCallback(async () => {
    setIsLoadingInquiries(true);
    try {
      const response = await fetch("/api/contact");
      if (response.ok) {
        const data: AdminContactMessage[] = await response.json();
        setInquiries(data);
      } else {
        showToast("Failed to load customer messages.", "error");
      }
    } catch {
      showToast("Connection error while loading customer messages.", "error");
    } finally {
      setIsLoadingInquiries(false);
    }
  });

  const handleDeleteInquiry = (id: string) => {
    showConfirm({
      title: "Delete Customer Message",
      message: "Are you sure you want to permanently delete this correspondence?",
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/contact?id=${id}`, { method: "DELETE" });
          if (response.ok) {
            setInquiries(prev => prev.filter(item => item.id !== id));
            showToast("Customer message deleted successfully.", "success");
          } else {
            showToast("Failed to delete the message.", "error");
          }
        } catch {
          showToast("Connection error while deleting the message.", "error");
        }
      }
    });
  };

  // Advances a message's tracking status (New -> Read -> Resolved) both in
  // the database and in the local list.
  const markInquiryStatus = useStableCallback(async (id: string, status: string) => {
    try {
      const response = await fetch(`/api/contact?id=${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (response.ok) {
        const updated: AdminContactMessage = await response.json();
        setInquiries(prev => prev.map(item => (item.id === id ? updated : item)));
        setSelectedInquiry(prev => (prev && prev.id === id ? updated : prev));
      } else {
        showToast("Failed to update the message status.", "error");
      }
    } catch {
      showToast("Connection error while updating the message status.", "error");
    }
  });

  // Fetch only when the inquiries tab becomes active — avoids a request on
  // every dashboard mount.
  useEffect(() => {
    if (active) void fetchInquiries();
  }, [active, fetchInquiries]);

  return {
    inquiries,
    setInquiries,
    isLoadingInquiries,
    setIsLoadingInquiries,
    selectedInquiry,
    setSelectedInquiry,
    fetchInquiries,
    handleDeleteInquiry,
    markInquiryStatus,
    showToast,
    showConfirm,
  };
}
