// components/admin/dashboard/UgcPanel.tsx
//
// User-generated content management surface. Owns its data hook so the
// dashboard parent stays slim; the hook stays mounted (state preserved
// across tab switches) while inactive tabs render nothing.

"use client";

import { useProducts } from "@/context/ProductsContext";
import { useAdminUgc } from "@/hooks/admin/useAdminUgc";

import { UgcTab } from "@/components/admin/dashboard/tabRegistry";

export const UgcPanel = ({ active }: { active: boolean }) => {
  const { products } = useProducts();
  const {
    ugcPosts,
    isLoadingUgc,
    newUgcImage,
    setNewUgcImage,
    newUgcUsername,
    setNewUgcUsername,
    newUgcInstagramUrl,
    setNewUgcInstagramUrl,
    newUgcLikes,
    setNewUgcLikes,
    newUgcProductId,
    setNewUgcProductId,
    isUploadingUgcImg,
    editingUgcPost,
    handleEditUgcPost,
    resetUgcForm,
    handleUgcImageUpload,
    handleCreateUgcPost,
    handleDeleteUgcPost,
  } = useAdminUgc({ active });

  if (!active) return null;

  return (
    <UgcTab
      handleCreateUgcPost={handleCreateUgcPost}
      handleDeleteUgcPost={handleDeleteUgcPost}
      handleEditUgcPost={handleEditUgcPost}
      handleUgcImageUpload={handleUgcImageUpload}
      isLoadingUgc={isLoadingUgc}
      isUploadingUgcImg={isUploadingUgcImg}
      editingUgcPost={editingUgcPost}
      resetUgcForm={resetUgcForm}
      newUgcImage={newUgcImage}
      newUgcInstagramUrl={newUgcInstagramUrl}
      newUgcLikes={newUgcLikes}
      newUgcProductId={newUgcProductId}
      newUgcUsername={newUgcUsername}
      setNewUgcImage={setNewUgcImage}
      setNewUgcInstagramUrl={setNewUgcInstagramUrl}
      setNewUgcLikes={setNewUgcLikes}
      setNewUgcProductId={setNewUgcProductId}
      setNewUgcUsername={setNewUgcUsername}
      ugcPosts={ugcPosts}
      products={products}
    />
  );
};
