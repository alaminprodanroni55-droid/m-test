"use client";

import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";

import type {
  AdminContactMessage
} from "@/types/admin";

export function useAdminInquiries({ active }: { active: boolean }) {

  const { showToast, showConfirm } = useFeedback();

  // ----- Inquiries -----
  const [inquiries, setInquiries] = useState<AdminContactMessage[]>([]);
  const [isLoadingInquiries, setIsLoadingInquiries] = useState(false);
  const [selectedInquiry, setSelectedInquiry] = useState<AdminContactMessage | null>(null);

  const fetchInquiries = async () => {
    setIsLoadingInquiries(true);
    try {
      const response = await fetch("/api/contact");
      if (response.ok) {
        const data: AdminContactMessage[] = await response.json();
        setInquiries(data);
      }
    } catch {} finally {
      setIsLoadingInquiries(false);
    }
  };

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
          }
        } catch {}
      }
    });
  };

  // Fetch only when the inquiries tab becomes active — avoids a request on
  // every dashboard mount.
  useEffect(() => {
    if (active) void fetchInquiries();
  }, [active]);

  return {
    inquiries,
    setInquiries,
    isLoadingInquiries,
    setIsLoadingInquiries,
    selectedInquiry,
    setSelectedInquiry,
    fetchInquiries,
    handleDeleteInquiry,
    showToast,
    showConfirm,
  };
}
