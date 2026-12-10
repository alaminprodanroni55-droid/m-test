"use client";

import type React from "react";
import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";

import type {
  AdminHeroSlide
} from "@/types/admin";

export function useAdminHeroSlider({ active }: { active: boolean }) {

  const { showToast, showConfirm } = useFeedback();

  // ----- Hero slides -----
  const [heroSlides, setHeroSlides] = useState<AdminHeroSlide[]>([]);
  const [isLoadingHero, setIsLoadingHero] = useState(false);
  const [editingSlide, setEditingSlide] = useState<AdminHeroSlide | null>(null);
  const [newSlideType, setNewSlideType] = useState<"image" | "video">("image");
  const [newSlideMediaUrl, setNewSlideMediaUrl] = useState("");
  const [newSlideSubtitle, setNewSlideSubtitle] = useState("");
  const [newSlideTitle, setNewSlideTitle] = useState("");
  const [newSlideCtaText, setNewSlideCtaText] = useState("Explore Collection");
  const [newSlideCtaLink, setNewSlideCtaLink] = useState("/shop");
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  const fetchHeroSlides = async () => {
    setIsLoadingHero(true);
    try {
      const res = await fetch("/api/hero-slides");
      if (res.ok) {
        const data: AdminHeroSlide[] = await res.json();
        setHeroSlides(data);
      }
    } catch {} finally {
      setIsLoadingHero(false);
    }
  };

  useEffect(() => {
    if (active) void fetchHeroSlides();
  }, [active]);

  const handleEditHeroSlideClick = (slide: AdminHeroSlide) => {
    setEditingSlide(slide);
    setNewSlideType((slide.type as "image" | "video") || "image");
    setNewSlideMediaUrl(slide.mediaUrl);
    setNewSlideSubtitle(slide.subtitle);
    setNewSlideTitle(slide.title);
    setNewSlideCtaText(slide.ctaText || "Explore Collection");
    setNewSlideCtaLink(slide.ctaLink || "/shop");
  };

  const resetHeroSlideForm = () => {
    setEditingSlide(null);
    setNewSlideType("image");
    setNewSlideMediaUrl("");
    setNewSlideSubtitle("");
    setNewSlideTitle("");
    setNewSlideCtaText("Explore Collection");
    setNewSlideCtaLink("/shop");
  };

  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingMedia(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const result = await res.json();
        setNewSlideMediaUrl(result.url);
        showToast("Banner media uploaded successfully!", "success");
      }
    } catch {} finally {
      setIsUploadingMedia(false);
    }
  };

  const handleCreateHeroSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSlideMediaUrl || !newSlideTitle || !newSlideSubtitle) {
      showToast("Please fill out all required fields.", "error");
      return;
    }

    try {
      if (editingSlide) {
        const res = await fetch("/api/hero-slides", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingSlide.id,
            type: newSlideType,
            mediaUrl: newSlideMediaUrl,
            subtitle: newSlideSubtitle,
            title: newSlideTitle,
            ctaText: newSlideCtaText,
            ctaLink: newSlideCtaLink,
          }),
        });

        if (res.ok) {
          const updatedSlide: AdminHeroSlide = await res.json();
          setHeroSlides((prev) =>
            prev.map((s) => (s.id === editingSlide.id ? updatedSlide : s))
          );
          showToast("Hero slide updated successfully!", "success");
          resetHeroSlideForm();
        } else {
          showToast("Failed to update hero slide.", "error");
        }
      } else {
        const res = await fetch("/api/hero-slides", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: newSlideType,
            mediaUrl: newSlideMediaUrl,
            subtitle: newSlideSubtitle,
            title: newSlideTitle,
            ctaText: newSlideCtaText,
            ctaLink: newSlideCtaLink,
            order: heroSlides.length,
          }),
        });

        if (res.ok) {
          const newSlide: AdminHeroSlide = await res.json();
          setHeroSlides((prev) => [...prev, newSlide]);
          showToast("Hero slide published live!", "success");
          resetHeroSlideForm();
        } else {
          showToast("Failed to create hero slide.", "error");
        }
      }
    } catch {
      showToast("Connection error.", "error");
    }
  };

  const handleDeleteHeroSlide = (id: string) => {
    showConfirm({
      title: "Delete Hero Banner",
      message: "Are you sure you want to permanently delete this banner?",
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/hero-slides?id=${id}`, { method: "DELETE" });
          if (res.ok) {
            setHeroSlides(prev => prev.filter(s => s.id !== id));
            showToast("Hero banner deleted.", "info");
          }
        } catch {}
      }
    });
  };

  return {
    heroSlides,
    setHeroSlides,
    isLoadingHero,
    setIsLoadingHero,
    editingSlide,
    setEditingSlide,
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
    setIsUploadingMedia,
    fetchHeroSlides,
    handleEditHeroSlideClick,
    resetHeroSlideForm,
    handleMediaUpload,
    handleCreateHeroSlide,
    handleDeleteHeroSlide,
    showToast,
    showConfirm,
  };
}
