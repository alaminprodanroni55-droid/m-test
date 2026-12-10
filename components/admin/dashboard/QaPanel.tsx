// components/admin/dashboard/QaPanel.tsx
//
// Public Q&A management surface. Owns its data hook so the dashboard
// parent stays slim; the hook stays mounted (state preserved across tab
// switches) while inactive tabs render nothing.

"use client";

import { useFeedback } from "@/context/FeedbackContext";
import { useProducts } from "@/context/ProductsContext";
import { useAdminQuestions } from "@/hooks/admin/useAdminQuestions";

import { QATab } from "@/components/admin/dashboard/tabRegistry";

export const QaPanel = ({ active }: { active: boolean }) => {
  const { showToast, showConfirm } = useFeedback();
  const { products } = useProducts();
  const {
    adminQuestions,
    setAdminQuestions,
    isLoadingQA,
    qaSearchQuery,
    setQaSearchQuery,
    answeringQuestion,
    setAnsweringQuestion,
    atelierAnswerText,
    setAtelierAnswerText,
    fetchAdminQuestions,
  } = useAdminQuestions({ active });

  if (!active) return null;

  return (
    <QATab
      adminQuestions={adminQuestions}
      answeringQuestion={answeringQuestion}
      atelierAnswerText={atelierAnswerText}
      fetchAdminQuestions={fetchAdminQuestions}
      isLoadingQA={isLoadingQA}
      qaSearchQuery={qaSearchQuery}
      setAdminQuestions={setAdminQuestions}
      setAnsweringQuestion={setAnsweringQuestion}
      setAtelierAnswerText={setAtelierAnswerText}
      setQaSearchQuery={setQaSearchQuery}
      showConfirm={showConfirm}
      showToast={showToast}
      products={products}
    />
  );
};
