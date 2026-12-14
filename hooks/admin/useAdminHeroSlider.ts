"use client";

import type React from "react";
import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";
import { isValidHeroCtaHref, isValidHeroMediaUrl, MAX_HERO_SLIDES } from "@/lib/hero-slides";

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
      const data = await res.json().catch(() => null);
      if (!res.ok || !Array.isArray(data)) {
        showToast(data?.error || "Failed to load the hero banners.", "error");
        return;
      }
      setHeroSlides(data as AdminHeroSlide[]);
    } catch {
      showToast("Network connection error while loading the hero banners.", "error");
    } finally {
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

    const maxBytes = newSlideType === "video" ? 50 * 1024 * 1024 : 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      showToast(
        newSlideType === "video"
          ? "Video file exceeds the 50MB limit."
          : "Image file exceeds the 5MB limit.",
        "error"
      );
      e.target.value = "";
      return;
    }

    setIsUploadingMedia(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "hero-banner");

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const result = await res.json().catch(() => null);
      if (res.ok && result?.url) {
        setNewSlideMediaUrl(result.url);
        showToast("Banner media uploaded successfully!", "success");
      } else {
        showToast(result?.error || "Failed to upload banner media. Please try again.", "error");
      }
    } catch {
      showToast("Upload connection error.", "error");
    } finally {
      setIsUploadingMedia(false);
      e.target.value = "";
    }
  };

  // Blocks the save when a media URL or CTA link holds a value the storefront
  // cannot render safely, and enforces the slide cap client-side too.
  const validateHeroSlideForm = (): string | null => {
    if (!newSlideMediaUrl.trim() || !newSlideTitle.trim() || !newSlideSubtitle.trim()) {
      return "Please fill out all required fields.";
    }
    if (!isValidHeroMediaUrl(newSlideMediaUrl)) {
      return "Media URL must be a full http(s):// link.";
    }
    if (!isValidHeroCtaHref(newSlideCtaLink)) {
      return "Button link must be a relative route (/shop) or a full http(s):// URL.";
    }
    if (!editingSlide && heroSlides.length >= MAX_HERO_SLIDES) {
      return `Hero banner limit reached (${MAX_HERO_SLIDES}). Delete a banner first.`;
    }
    return null;
  };

  const handleCreateHeroSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateHeroSlideForm();
    if (validationError) {
      showToast(validationError, "error");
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
          } else {
            const data = await res.json().catch(() => null);
            showToast(data?.error || "Failed to delete the hero banner. Please try again.", "error");
          }
        } catch {
          showToast("Connection error while deleting the hero banner.", "error");
        }
      }
    });
  };

  // Swaps the display order with the neighbouring banner and persists both
  // rows; failures roll the local state back and surface a loud error.
  const handleMoveHeroSlide = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= heroSlides.length) return;

    const current = heroSlides[index];
    const target = heroSlides[targetIndex];

    setHeroSlides((prev) => {
      const next = [...prev];
      next[index] = target;
      next[targetIndex] = current;
      return next;
    });

    try {
      const results = await Promise.all([
        fetch("/api/hero-slides", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: current.id, order: targetIndex }),
        }),
        fetch("/api/hero-slides", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: target.id, order: index }),
        }),
      ]);
      if (results.every((r) => r.ok)) {
        showToast("Banner order updated.", "success");
      } else {
        setHeroSlides((prev) => {
          const next = [...prev];
          next[index] = current;
          next[targetIndex] = target;
          return next;
        });
        showToast("Failed to update the banner order. Please try again.", "error");
      }
    } catch {
      setHeroSlides((prev) => {
        const next = [...prev];
        next[index] = current;
        next[targetIndex] = target;
        return next;
      });
      showToast("Connection error while updating the banner order.", "error");
    }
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
    handleMoveHeroSlide,
    showToast,
    showConfirm,
  };
}
