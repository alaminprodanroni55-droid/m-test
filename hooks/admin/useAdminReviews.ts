"use client";

import type React from "react";
import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";

import type {
  AdminReview
} from "@/types/admin";

export function useAdminReviews({ active }: { active: boolean }) {

  const { showToast } = useFeedback();

  // ----- Reviews -----
  const [adminReviews, setAdminReviews] = useState<AdminReview[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);
  const [reviewSearchQuery, setReviewSearchQuery] = useState("");
  const [replyingReview, setReplyingReview] = useState<AdminReview | null>(null);
  const [adminReplyText, setAdminReplyText] = useState("");
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [editingReviewItem, setEditingReviewItem] = useState<AdminReview | null>(null);

  const [revProductId, setRevProductId] = useState<number | "">("");
  const [revAuthor, setRevAuthor] = useState("");
  const [revAvatar, setRevAvatar] = useState("");
  const [revRating, setRevRating] = useState<number>(5);
  const [revTitle, setRevTitle] = useState("");
  const [revContent, setRevContent] = useState("");
  const [revVerified, setRevVerified] = useState(true);
  const [revResponse, setRevResponse] = useState("");
  const [revImagesText, setRevImagesText] = useState("");
  const [revVideosText, setRevVideosText] = useState("");
  const [revDate, setRevDate] = useState("");
  const [revHelpfulCount, setRevHelpfulCount] = useState<number>(0);
  const [isUploadingRevAvatar, setIsUploadingRevAvatar] = useState(false);

  const fetchAdminReviews = async () => {
    setIsLoadingReviews(true);
    try {
      const res = await fetch("/api/reviews?all=true&limit=200");
      if (res.ok) {
        const data: AdminReview[] = await res.json();
        setAdminReviews(data);
      }
    } catch {} finally {
      setIsLoadingReviews(false);
    }
  };

  useEffect(() => {
    if (active) void fetchAdminReviews();
  }, [active]);

  const handleRevAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingRevAvatar(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const result = await res.json();
        setRevAvatar(result.url);
        showToast("Profile avatar uploaded successfully!", "success");
      }
    } catch {} finally {
      setIsUploadingRevAvatar(false);
    }
  };

  return {
    adminReviews,
    setAdminReviews,
    isLoadingReviews,
    setIsLoadingReviews,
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
    setIsUploadingRevAvatar,
    fetchAdminReviews,
    handleRevAvatarUpload,
    showToast,
  };
}
