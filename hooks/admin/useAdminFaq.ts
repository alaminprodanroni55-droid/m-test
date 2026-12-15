"use client";

import type React from "react";
import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";
import { useStableCallback } from "@/hooks/useStableCallback";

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
  const [editingFaq, setEditingFaq] = useState<AdminFaq | null>(null);

  const fetchFaqs = useStableCallback(async () => {
    setIsLoadingFaq(true);
    try {
      const res = await fetch("/api/faq");
      if (res.ok) {
        const data: AdminFaq[] = await res.json();
        setFaqList(data);
      } else {
        showToast("Failed to load FAQs.", "error");
      }
    } catch {
      showToast("Connection error while loading FAQs.", "error");
    } finally {
      setIsLoadingFaq(false);
    }
  });

  useEffect(() => {
    if (active) void fetchFaqs();
  }, [active, fetchFaqs]);

  const resetFaqForm = () => {
    setEditingFaq(null);
    setNewFaqQuestion("");
    setNewFaqAnswer("");
  };

  // Populates the form for editing an existing item instead of
  // delete-and-recreate (which would lose its translations).
  const handleEditFaq = (item: AdminFaq) => {
    setEditingFaq(item);
    setNewFaqQuestion(item.question);
    setNewFaqAnswer(item.answer);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCreateFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFaqQuestion || !newFaqAnswer) {
      showToast("Please enter both question and answer.", "error");
      return;
    }

    const payload = {
      question: newFaqQuestion,
      answer: newFaqAnswer,
      ...(editingFaq ? {} : { order: faqList.length }),
    };

    try {
      const res = editingFaq
        ? await fetch("/api/faq", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: editingFaq.id, ...payload }),
          })
        : await fetch("/api/faq", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

      if (res.ok) {
        const saved: AdminFaq = await res.json();
        setFaqList(prev =>
          editingFaq
            ? prev.map(f => (f.id === saved.id ? saved : f))
            : [...prev, saved]
        );
        showToast(
          editingFaq ? "FAQ updated successfully." : "FAQ question published live!",
          "success"
        );
        resetFaqForm();
      } else {
        const errorData = await res.json().catch(() => null);
        showToast(errorData?.error || "Failed to save the FAQ.", "error");
      }
    } catch {
      showToast("Connection error while saving the FAQ.", "error");
    }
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
          } else {
            showToast("Failed to delete the FAQ.", "error");
          }
        } catch {
          showToast("Connection error while deleting the FAQ.", "error");
        }
      }
    });
  };

  // Moves an item one position up or down by re-deriving the full ordering
  // from the current list and pushing it through the atomic reorder endpoint.
  const handleMoveFaq = async (id: string, direction: "up" | "down") => {
    const sorted = [...faqList].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const idx = sorted.findIndex(f => f.id === id);
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (idx === -1 || swapIdx < 0 || swapIdx >= sorted.length) return;

    [sorted[idx], sorted[swapIdx]] = [sorted[swapIdx], sorted[idx]];
    const reordered = sorted.map((f, i) => ({ ...f, order: i }));
    setFaqList(reordered);

    try {
      const res = await fetch("/api/faq", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: reordered.map(f => ({ id: f.id, order: f.order ?? 0 })),
        }),
      });
      if (!res.ok) {
        showToast("Failed to save the new order.", "error");
        void fetchFaqs();
      }
    } catch {
      showToast("Connection error while saving the new order.", "error");
      void fetchFaqs();
    }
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
    editingFaq,
    fetchFaqs,
    handleEditFaq,
    resetFaqForm,
    handleMoveFaq,
    handleCreateFaq,
    handleDeleteFaq,
    showToast,
    showConfirm,
  };
}
