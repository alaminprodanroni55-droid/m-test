"use client";

import { useEffect, useState } from "react";

import type {
  AdminQuestion
} from "@/types/admin";

export function useAdminQuestions({ active }: { active: boolean }) {

  // ----- Product Q&A -----
  const [adminQuestions, setAdminQuestions] = useState<AdminQuestion[]>([]);
  const [isLoadingQA, setIsLoadingQA] = useState(false);
  const [qaSearchQuery, setQaSearchQuery] = useState("");
  const [answeringQuestion, setAnsweringQuestion] = useState<AdminQuestion | null>(null);
  const [atelierAnswerText, setAtelierAnswerText] = useState("");

  const fetchAdminQuestions = async () => {
    setIsLoadingQA(true);
    try {
      const res = await fetch("/api/questions?all=true");
      if (res.ok) {
        const data: AdminQuestion[] = await res.json();
        setAdminQuestions(data);
      }
    } catch {} finally {
      setIsLoadingQA(false);
    }
  };

  useEffect(() => {
    if (active) void fetchAdminQuestions();
  }, [active]);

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
