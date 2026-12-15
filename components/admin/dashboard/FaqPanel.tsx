// components/admin/dashboard/FaqPanel.tsx
//
// FAQ management surface. Owns its data hook so the dashboard parent
// stays slim; the hook stays mounted (state preserved across tab
// switches) while inactive tabs render nothing.

"use client";

import { useAdminFaq } from "@/hooks/admin/useAdminFaq";

import { FaqTab } from "@/components/admin/dashboard/tabRegistry";

export const FaqPanel = ({ active }: { active: boolean }) => {
  const {
    faqList,
    isLoadingFaq,
    newFaqQuestion,
    setNewFaqQuestion,
    newFaqAnswer,
    setNewFaqAnswer,
    editingFaq,
    handleEditFaq,
    resetFaqForm,
    handleMoveFaq,
    fetchFaqs,
    handleCreateFaq,
    handleDeleteFaq,
  } = useAdminFaq({ active });

  if (!active) return null;

  return (
    <FaqTab
      faqList={faqList}
      handleCreateFaq={handleCreateFaq}
      handleDeleteFaq={handleDeleteFaq}
      handleEditFaq={handleEditFaq}
      handleMoveFaq={handleMoveFaq}
      resetFaqForm={resetFaqForm}
      editingFaq={editingFaq}
      isLoadingFaq={isLoadingFaq}
      newFaqAnswer={newFaqAnswer}
      newFaqQuestion={newFaqQuestion}
      setNewFaqAnswer={setNewFaqAnswer}
      setNewFaqQuestion={setNewFaqQuestion}
      refetchFaqs={fetchFaqs}
    />
  );
};
