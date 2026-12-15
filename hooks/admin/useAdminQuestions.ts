"use client";

import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";
import { useStableCallback } from "@/hooks/useStableCallback";

import type {
  AdminQuestion
} from "@/types/admin";

export function useAdminQuestions({ active }: { active: boolean }) {

  const { showToast } = useFeedback();

  // ----- Product Q&A -----
  const [adminQuestions, setAdminQuestions] = useState<AdminQuestion[]>([]);
  const [isLoadingQA, setIsLoadingQA] = useState(false);
  const [qaSearchQuery, setQaSearchQuery] = useState("");
  const [answeringQuestion, setAnsweringQuestion] = useState<AdminQuestion | null>(null);
  const [atelierAnswerText, setAtelierAnswerText] = useState("");

  const fetchAdminQuestions = useStableCallback(async () => {
    setIsLoadingQA(true);
    try {
      const res = await fetch("/api/questions?all=true");
      if (res.ok) {
        const data: AdminQuestion[] = await res.json();
        setAdminQuestions(data);
      } else {
        showToast("Failed to load Q&A directory.", "error");
      }
    } catch {
      showToast("Connection error while loading Q&A directory.", "error");
    } finally {
      setIsLoadingQA(false);
    }
  });

  useEffect(() => {
    if (active) void fetchAdminQuestions();
  }, [active, fetchAdminQuestions]);

  return {
    adminQuestions,
    setAdminQuestions,
    isLoadingQA,
    setIsLoadingQA,
    qaSearchQuery,
    setQaSearchQuery,
    answeringQuestion,
    setAnsweringQuestion,
    atelierAnswerText,
    setAtelierAnswerText,
    fetchAdminQuestions,
  };
}
