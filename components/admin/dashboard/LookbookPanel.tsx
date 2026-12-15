// components/admin/dashboard/LookbookPanel.tsx
//
// Lookbook management surface. Owns its data hook so the dashboard
// parent stays slim; the hook stays mounted (state preserved across tab
// switches) while inactive tabs render nothing.

"use client";

import { useProducts } from "@/context/ProductsContext";
import { useAdminLookbook } from "@/hooks/admin/useAdminLookbook";

import { LookbookTab } from "@/components/admin/dashboard/tabRegistry";

export const LookbookPanel = ({ active }: { active: boolean }) => {
  const { products } = useProducts();
  const {
    lookbookList,
    isLoadingLookbook,
    newLookTitle,
    setNewLookTitle,
    newLookCategory,
    setNewLookCategory,
    newLookDescription,
    setNewLookDescription,
    newLookDesignerNote,
    setNewLookDesignerNote,
    newLookImage,
    setNewLookImage,
    selectedLookProductIds,
    isUploadingLookImg,
    editingLook,
    fetchLookbooks,
    handleEditLookbook,
    resetLookForm,
    handleLookbookImageUpload,
    handleCreateLookbook,
    handleDeleteLookbook,
    toggleProductSelection,
  } = useAdminLookbook({ active });

  if (!active) return null;

  return (
    <LookbookTab
      handleCreateLookbook={handleCreateLookbook}
      handleDeleteLookbook={handleDeleteLookbook}
      handleEditLookbook={handleEditLookbook}
      handleLookbookImageUpload={handleLookbookImageUpload}
      isLoadingLookbook={isLoadingLookbook}
      isUploadingLookImg={isUploadingLookImg}
      lookbookList={lookbookList}
      newLookCategory={newLookCategory}
      newLookDescription={newLookDescription}
      newLookDesignerNote={newLookDesignerNote}
      newLookImage={newLookImage}
      newLookTitle={newLookTitle}
      selectedLookProductIds={selectedLookProductIds}
      setNewLookCategory={setNewLookCategory}
      setNewLookDescription={setNewLookDescription}
      setNewLookDesignerNote={setNewLookDesignerNote}
      setNewLookImage={setNewLookImage}
      setNewLookTitle={setNewLookTitle}
      toggleProductSelection={toggleProductSelection}
      products={products}
      editingLook={editingLook}
      resetLookForm={resetLookForm}
      refetchLookbooks={fetchLookbooks}
    />
  );
};
