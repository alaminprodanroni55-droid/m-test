// components/admin/dashboard/HeroSliderPanel.tsx
//
// Hero slider management surface. Owns its data hook so the dashboard
// parent stays slim; the hook stays mounted (state preserved across tab
// switches) while inactive tabs render nothing.

"use client";

import { useAdminHeroSlider } from "@/hooks/admin/useAdminHeroSlider";

import { HeroSliderTab } from "@/components/admin/dashboard/tabRegistry";

export const HeroSliderPanel = ({ active }: { active: boolean }) => {
  const {
    heroSlides,
    isLoadingHero,
    editingSlide,
    newSlideType,
    setNewSlideType,
    newSlideMediaUrl,
    setNewSlideMediaUrl,
    newSlideSubtitle,
    setNewSlideSubtitle,
    newSlideTitle,
    setNewSlideTitle,
    newSlideCtaText,
    setNewSlideCtaText,
    newSlideCtaLink,
    setNewSlideCtaLink,
    isUploadingMedia,
    handleEditHeroSlideClick,
    resetHeroSlideForm,
    handleMediaUpload,
    handleCreateHeroSlide,
    handleDeleteHeroSlide,
    handleMoveHeroSlide,
  } = useAdminHeroSlider({ active });

  if (!active) return null;

  return (
    <HeroSliderTab
      editingSlide={editingSlide}
      handleCreateHeroSlide={handleCreateHeroSlide}
      handleDeleteHeroSlide={handleDeleteHeroSlide}
      handleEditHeroSlideClick={handleEditHeroSlideClick}
      handleMoveHeroSlide={handleMoveHeroSlide}
      handleMediaUpload={handleMediaUpload}
      heroSlides={heroSlides}
      isLoadingHero={isLoadingHero}
      isUploadingMedia={isUploadingMedia}
      newSlideCtaLink={newSlideCtaLink}
      newSlideCtaText={newSlideCtaText}
      newSlideMediaUrl={newSlideMediaUrl}
      newSlideSubtitle={newSlideSubtitle}
      newSlideTitle={newSlideTitle}
      newSlideType={newSlideType}
      resetHeroSlideForm={resetHeroSlideForm}
      setNewSlideCtaLink={setNewSlideCtaLink}
      setNewSlideCtaText={setNewSlideCtaText}
      setNewSlideMediaUrl={setNewSlideMediaUrl}
      setNewSlideSubtitle={setNewSlideSubtitle}
      setNewSlideTitle={setNewSlideTitle}
      setNewSlideType={setNewSlideType}
    />
  );
};
