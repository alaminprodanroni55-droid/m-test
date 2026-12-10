// components/admin/dashboard/ReviewsPanel.tsx
//
// Review moderation surface. Owns its data hook so the dashboard parent
// stays slim; the hook stays mounted (state preserved across tab
// switches) while inactive tabs render nothing.

"use client";

import { useFeedback } from "@/context/FeedbackContext";
import { useProducts } from "@/context/ProductsContext";
import { useAdminReviews } from "@/hooks/admin/useAdminReviews";

import { ReviewsTab } from "@/components/admin/dashboard/tabRegistry";

export const ReviewsPanel = ({ active }: { active: boolean }) => {
  const { showToast, showConfirm } = useFeedback();
  const { products } = useProducts();
  const {
    adminReviews,
    setAdminReviews,
    isLoadingReviews,
    reviewSearchQuery,
    setReviewSearchQuery,
    replyingReview,
    setReplyingReview,
    adminReplyText,
    setAdminReplyText,
    reviewModalOpen,
    setReviewModalOpen,
    editingReviewItem,
    setEditingReviewItem,
    revProductId,
    setRevProductId,
    revAuthor,
    setRevAuthor,
    revAvatar,
    setRevAvatar,
    revRating,
    setRevRating,
    revTitle,
    setRevTitle,
    revContent,
    setRevContent,
    revVerified,
    setRevVerified,
    revResponse,
    setRevResponse,
    revImagesText,
    setRevImagesText,
    revVideosText,
    setRevVideosText,
    revDate,
    setRevDate,
    revHelpfulCount,
    setRevHelpfulCount,
    isUploadingRevAvatar,
    handleRevAvatarUpload,
  } = useAdminReviews({ active });

  if (!active) return null;

  return (
    <ReviewsTab
      adminReplyText={adminReplyText}
      adminReviews={adminReviews}
      editingReviewItem={editingReviewItem}
      handleRevAvatarUpload={handleRevAvatarUpload}
      isLoadingReviews={isLoadingReviews}
      isUploadingRevAvatar={isUploadingRevAvatar}
      replyingReview={replyingReview}
      revAuthor={revAuthor}
      revAvatar={revAvatar}
      revContent={revContent}
      revDate={revDate}
      revHelpfulCount={revHelpfulCount}
      revImagesText={revImagesText}
      revProductId={revProductId}
      revRating={revRating}
      revResponse={revResponse}
      revTitle={revTitle}
      revVerified={revVerified}
      revVideosText={revVideosText}
      reviewModalOpen={reviewModalOpen}
      reviewSearchQuery={reviewSearchQuery}
      setAdminReplyText={setAdminReplyText}
      setAdminReviews={setAdminReviews}
      setEditingReviewItem={setEditingReviewItem}
      setReplyingReview={setReplyingReview}
      setRevAuthor={setRevAuthor}
      setRevAvatar={setRevAvatar}
      setRevContent={setRevContent}
      setRevDate={setRevDate}
      setRevHelpfulCount={setRevHelpfulCount}
      setRevImagesText={setRevImagesText}
      setRevProductId={setRevProductId}
      setRevRating={setRevRating}
      setRevResponse={setRevResponse}
      setRevTitle={setRevTitle}
      setRevVerified={setRevVerified}
      setRevVideosText={setRevVideosText}
      setReviewModalOpen={setReviewModalOpen}
      setReviewSearchQuery={setReviewSearchQuery}
      showConfirm={showConfirm}
      showToast={showToast}
      products={products}
    />
  );
};
