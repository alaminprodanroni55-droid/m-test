// components/admin/dashboard/TestimonialsPanel.tsx
//
// Testimonial management surface. Owns its data hook so the dashboard
// parent stays slim; the hook stays mounted (state preserved across tab
// switches) while inactive tabs render nothing.

"use client";

import { useAdminTestimonials } from "@/hooks/admin/useAdminTestimonials";

import { TestimonialsTab } from "@/components/admin/dashboard/tabRegistry";

export const TestimonialsPanel = ({ active }: { active: boolean }) => {
  const {
    adminTestimonials,
    setAdminTestimonials,
    isLoadingTestimonials,
    newTestName,
    setNewTestName,
    newTestTitle,
    setNewTestTitle,
    newTestAvatar,
    setNewTestAvatar,
    newTestQuote,
    setNewTestQuote,
    newTestRating,
    setNewTestRating,
    newTestImage,
    setNewTestImage,
    newTestVideo,
    setNewTestVideo,
    handleCreateTestimonial,
    handleDeleteTestimonial,
  } = useAdminTestimonials({ active });

  if (!active) return null;

  return (
    <TestimonialsTab
      adminTestimonials={adminTestimonials}
      setAdminTestimonials={setAdminTestimonials}
      handleCreateTestimonial={handleCreateTestimonial}
      handleDeleteTestimonial={handleDeleteTestimonial}
      isLoadingTestimonials={isLoadingTestimonials}
      newTestAvatar={newTestAvatar}
      newTestImage={newTestImage}
      newTestName={newTestName}
      newTestQuote={newTestQuote}
      newTestRating={newTestRating}
      newTestTitle={newTestTitle}
      newTestVideo={newTestVideo}
      setNewTestAvatar={setNewTestAvatar}
      setNewTestImage={setNewTestImage}
      setNewTestName={setNewTestName}
      setNewTestQuote={setNewTestQuote}
      setNewTestRating={setNewTestRating}
      setNewTestTitle={setNewTestTitle}
      setNewTestVideo={setNewTestVideo}
    />
  );
};
