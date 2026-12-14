// components/admin/dashboard/GatewaysPanel.tsx
//
// Payment gateway management surface. Owns its data hook so the
// dashboard parent stays slim; the hook stays mounted (state preserved
// across tab switches) while inactive tabs render nothing.

"use client";

import { useAdminGateways } from "@/hooks/admin/useAdminGateways";

import { GatewaysTab } from "@/components/admin/dashboard/tabRegistry";

export const GatewaysPanel = ({ active }: { active: boolean }) => {
  const {
    customGateways,
    newGwName,
    setNewGwName,
    newGwAccount,
    setNewGwAccount,
    editingGateway,
    gwBlocks,
    setGwBlocks,
    handleEditGatewayClick,
    resetGatewayForm,
    handleCreateGateway,
    toggleGatewayStatus,
    deleteGateway,
    handleGwDetailImageUpload,
    translationsGateway,
    translationsActiveLang,
    translationDrafts,
    translationsEdited,
    isSavingTranslations,
    openTranslationsFor,
    closeTranslations,
    setTranslationsActiveLang,
    updatePaymentTranslationField,
    handleSaveGatewayTranslations,
  } = useAdminGateways();

  if (!active) return null;

  return (
    <GatewaysTab
      customGateways={customGateways}
      deleteGateway={deleteGateway}
      editingGateway={editingGateway}
      gwBlocks={gwBlocks}
      handleCreateGateway={handleCreateGateway}
      handleEditGatewayClick={handleEditGatewayClick}
      handleGwDetailImageUpload={handleGwDetailImageUpload}
      isSavingTranslations={isSavingTranslations}
      newGwAccount={newGwAccount}
      newGwName={newGwName}
      openTranslationsFor={openTranslationsFor}
      closeTranslations={closeTranslations}
      paymentTranslationDrafts={translationDrafts}
      paymentTranslationsEdited={translationsEdited}
      resetGatewayForm={resetGatewayForm}
      saveGatewayTranslations={handleSaveGatewayTranslations}
      setGwBlocks={setGwBlocks}
      setNewGwAccount={setNewGwAccount}
      setNewGwName={setNewGwName}
      setTranslationsActiveLang={setTranslationsActiveLang}
      toggleGatewayStatus={toggleGatewayStatus}
      translationsActiveLang={translationsActiveLang}
      translationsGateway={translationsGateway}
      updatePaymentTranslationField={updatePaymentTranslationField}
    />
  );
};
