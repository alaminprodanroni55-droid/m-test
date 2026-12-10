"use client";

import type React from "react";
import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";

import type {
  AdminFaq
} from "@/types/admin";

export function useAdminFaq({ active }: { active: boolean }) {

  const { showToast, showConfirm } = useFeedback();

  // ----- FAQ -----
  const [faqList, setFaqList] = useState<AdminFaq[]>([]);
  const [isLoadingFaq, setIsLoadingFaq] = useState(false);
  const [newFaqQuestion, setNewFaqQuestion] = useState("");
  const [newFaqAnswer, setNewFaqAnswer] = useState("");

  const fetchFaqs = async () => {
    setIsLoadingFaq(true);
    try {
      const res = await fetch("/api/faq");
      if (res.ok) {
        const data: AdminFaq[] = await res.json();
        setFaqList(data);
      }
    } catch {} finally {
      setIsLoadingFaq(false);
    }
  };

  useEffect(() => {
    if (active) void fetchFaqs();
  }, [active]);

  const handleCreateFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFaqQuestion || !newFaqAnswer) {
      showToast("Please enter both question and answer.", "error");
      return;
    }

    try {
      const res = await fetch("/api/faq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: newFaqQuestion,
          answer: newFaqAnswer,
          order: faqList.length,
        }),
      });

      if (res.ok) {
        const newFaq: AdminFaq = await res.json();
        setFaqList(prev => [...prev, newFaq]);
        showToast("FAQ question published live!", "success");
        setNewFaqQuestion(""); setNewFaqAnswer("");
      }
    } catch {}
  };

  const handleDeleteFaq = (id: string) => {
    showConfirm({
      title: "Delete FAQ",
      message: "Are you sure you want to delete this FAQ item?",
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/faq?id=${id}`, { method: "DELETE" });
          if (res.ok) {
            setFaqList(prev => prev.filter(item => item.id !== id));
            showToast("FAQ deleted.", "info");
          }
        } catch {}
      }
    });
  };

  return {
    faqList,
    setFaqList,
    isLoadingFaq,
    setIsLoadingFaq,
    newFaqQuestion,
    setNewFaqQuestion,
    newFaqAnswer,
    setNewFaqAnswer,
    fetchFaqs,
    handleCreateFaq,
    handleDeleteFaq,
    showToast,
    showConfirm,
  };
}
