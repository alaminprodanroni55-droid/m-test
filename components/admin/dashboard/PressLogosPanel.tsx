// components/admin/dashboard/PressLogosPanel.tsx
//
// Press logo management surface. Owns its data hook so the dashboard
// parent stays slim; the hook stays mounted (state preserved across tab
// switches) while inactive tabs render nothing.

"use client";

import { useAdminPressLogos } from "@/hooks/admin/useAdminPressLogos";

import { PressLogosTab } from "@/components/admin/dashboard/tabRegistry";

export const PressLogosPanel = ({ active }: { active: boolean }) => {
  const {
    pressLogos,
    isLoadingPress,
    editingPress,
    newPressName,
    setNewPressName,
    newPressLogoUrl,
    setNewPressLogoUrl,
    newPressLinkUrl,
    setNewPressLinkUrl,
    isUploadingPressImg,
    handleEditPressLogoClick,
    resetPressForm,
    handlePressImageUpload,
    handleCreatePressLogo,
    handleDeletePressLogo,
    handleMovePressLogo,
  } = useAdminPressLogos({ active });

  if (!active) return null;

  return (
    <PressLogosTab
      editingPress={editingPress}
      handleCreatePressLogo={handleCreatePressLogo}
      handleDeletePressLogo={handleDeletePressLogo}
      handleEditPressLogoClick={handleEditPressLogoClick}
      handleMovePressLogo={handleMovePressLogo}
      handlePressImageUpload={handlePressImageUpload}
      isLoadingPress={isLoadingPress}
      isUploadingPressImg={isUploadingPressImg}
      newPressLinkUrl={newPressLinkUrl}
      newPressLogoUrl={newPressLogoUrl}
      newPressName={newPressName}
      pressLogos={pressLogos}
      resetPressForm={resetPressForm}
      setNewPressLinkUrl={setNewPressLinkUrl}
      setNewPressLogoUrl={setNewPressLogoUrl}
      setNewPressName={setNewPressName}
    />
  );
};
