"use client";

import type React from "react";
import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";
import { useStableCallback } from "@/hooks/useStableCallback";

import type {
  AdminTestimonial
} from "@/types/admin";

export function useAdminTestimonials({ active }: { active: boolean }) {

  const { showToast, showConfirm } = useFeedback();

  // ----- Testimonials -----
  const [adminTestimonials, setAdminTestimonials] = useState<AdminTestimonial[]>([]);
  const [isLoadingTestimonials, setIsLoadingTestimonials] = useState(false);
  const [newTestName, setNewTestName] = useState("");
  const [newTestTitle, setNewTestTitle] = useState("Verified Patron · New York");
  const [newTestAvatar, setNewTestAvatar] = useState("");
  const [newTestQuote, setNewTestQuote] = useState("");
  const [newTestRating, setNewTestRating] = useState<number>(5);
  const [newTestImage, setNewTestImage] = useState("");
  const [newTestVideo, setNewTestVideo] = useState("");

  const fetchTestimonials = useStableCallback(async () => {
    setIsLoadingTestimonials(true);
    try {
      const res = await fetch("/api/testimonials");
      if (res.ok) {
        const data: AdminTestimonial[] = await res.json();
        setAdminTestimonials(data);
      } else {
        showToast("Failed to load client stories.", "error");
      }
    } catch {
      showToast("Connection error while loading client stories.", "error");
    } finally {
      setIsLoadingTestimonials(false);
    }
  });

  useEffect(() => {
    if (active) void fetchTestimonials();
  }, [active, fetchTestimonials]);

  const handleCreateTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTestName || !newTestQuote) {
      showToast("Please complete customer name and quote.", "error");
      return;
    }

    try {
      const res = await fetch("/api/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newTestName,
          title: newTestTitle,
          avatar: newTestAvatar,
          quote: newTestQuote,
          rating: newTestRating,
          image: newTestImage,
          video: newTestVideo,
        }),
      });

      if (res.ok) {
        const newStory: AdminTestimonial = await res.json();
        setAdminTestimonials(prev => [newStory, ...prev]);
        showToast("Client story published live!", "success");
        setNewTestName(""); setNewTestQuote(""); setNewTestAvatar(""); setNewTestImage(""); setNewTestVideo("");
      } else {
        const errorData = await res.json().catch(() => null);
        showToast(errorData?.error || "Failed to publish the client story.", "error");
      }
    } catch {
      showToast("Connection error while publishing the client story.", "error");
    }
  };

  const handleDeleteTestimonial = (id: string) => {
    showConfirm({
      title: "Delete Client Story",
      message: "Are you sure you want to delete this customer story?",
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/testimonials?id=${id}`, { method: "DELETE" });
          if (res.ok) {
            setAdminTestimonials(prev => prev.filter(item => item.id !== id));
            showToast("Testimonial deleted.", "info");
          } else {
            showToast("Failed to delete the client story.", "error");
          }
        } catch {
          showToast("Connection error while deleting the client story.", "error");
        }
      }
    });
  };

  return {
    adminTestimonials,
    setAdminTestimonials,
    isLoadingTestimonials,
    setIsLoadingTestimonials,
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
    fetchTestimonials,
    handleCreateTestimonial,
    handleDeleteTestimonial,
    showToast,
    showConfirm,
  };
}
