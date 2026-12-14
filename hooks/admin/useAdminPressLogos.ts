"use client";

import type React from "react";
import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";
import {
  MAX_PRESS_LOGOS,
  isValidPressLinkUrl,
  isValidPressLogoUrl,
} from "@/lib/press-logos";

import type {
  AdminPressLogo
} from "@/types/admin";

export function useAdminPressLogos({ active }: { active: boolean }) {

  const { showToast, showConfirm } = useFeedback();

  // ----- Press logos -----
  const [pressLogos, setPressLogos] = useState<AdminPressLogo[]>([]);
  const [isLoadingPress, setIsLoadingPress] = useState(false);
  const [editingPress, setEditingPress] = useState<AdminPressLogo | null>(null);
  const [newPressName, setNewPressName] = useState("");
  const [newPressLogoUrl, setNewPressLogoUrl] = useState("");
  const [newPressLinkUrl, setNewPressLinkUrl] = useState("");
  const [isUploadingPressImg, setIsUploadingPressImg] = useState(false);

  const fetchPressLogos = async () => {
    setIsLoadingPress(true);
    try {
      const res = await fetch("/api/press-logos");
      const data = await res.json().catch(() => null);
      if (!res.ok || !Array.isArray(data)) {
        showToast(data?.error || "Failed to load the press partners.", "error");
        return;
      }
      setPressLogos(data as AdminPressLogo[]);
    } catch {
      showToast("Network connection error while loading the press partners.", "error");
    } finally {
      setIsLoadingPress(false);
    }
  };

  useEffect(() => {
    if (active) void fetchPressLogos();
  }, [active]);

  const handleEditPressLogoClick = (item: AdminPressLogo) => {
    setEditingPress(item);
    setNewPressName(item.name);
    setNewPressLogoUrl(item.logoUrl || "");
    setNewPressLinkUrl(item.linkUrl || "");
  };

  const resetPressForm = () => {
    setEditingPress(null);
    setNewPressName("");
    setNewPressLogoUrl("");
    setNewPressLinkUrl("");
  };

  const handlePressImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast("Image file exceeds the 5MB limit.", "error");
      e.target.value = "";
      return;
    }

    setIsUploadingPressImg(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "press-logos");

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const result = await res.json().catch(() => null);
      if (res.ok && result?.url) {
        setNewPressLogoUrl(result.url);
        showToast("Logo image uploaded successfully!", "success");
      } else {
        showToast(result?.error || "Failed to upload the logo image. Please try again.", "error");
      }
    } catch {
      showToast("Upload connection error.", "error");
    } finally {
      setIsUploadingPressImg(false);
      e.target.value = "";
    }
  };

  // Blocks the save when a URL holds a value the storefront cannot render
  // safely, and enforces the partner cap client-side too.
  const validatePressForm = (): string | null => {
    if (!newPressName.trim()) {
      return "Please enter brand or publication name.";
    }
    if (newPressLogoUrl.trim() && !isValidPressLogoUrl(newPressLogoUrl)) {
      return "Logo URL must be a full http(s):// link.";
    }
    if (newPressLinkUrl.trim() && !isValidPressLinkUrl(newPressLinkUrl)) {
      return "Redirect link must be a relative route (/shop) or a full http(s):// URL.";
    }
    if (!editingPress && pressLogos.length >= MAX_PRESS_LOGOS) {
      return `Press partner limit reached (${MAX_PRESS_LOGOS}). Delete a partner first.`;
    }
    return null;
  };

  const handleCreatePressLogo = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validatePressForm();
    if (validationError) {
      showToast(validationError, "error");
      return;
    }

    try {
      if (editingPress) {
        const res = await fetch("/api/press-logos", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingPress.id,
            name: newPressName,
            logoUrl: newPressLogoUrl || null,
            linkUrl: newPressLinkUrl || null,
          }),
        });

        if (res.ok) {
          const updatedItem: AdminPressLogo = await res.json();
          setPressLogos((prev) =>
            prev.map((item) => (item.id === editingPress.id ? updatedItem : item))
          );
          showToast("Press partner updated successfully!", "success");
          resetPressForm();
        } else {
          const data = await res.json().catch(() => null);
          showToast(data?.error || "Failed to update the press partner.", "error");
        }
      } else {
        const res = await fetch("/api/press-logos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: newPressName,
            logoUrl: newPressLogoUrl || null,
            linkUrl: newPressLinkUrl || null,
            order: pressLogos.length,
          }),
        });

        if (res.ok) {
          const newItem: AdminPressLogo = await res.json();
          setPressLogos(prev => [...prev, newItem]);
          showToast("Press partner added successfully!", "success");
          resetPressForm();
        } else {
          const data = await res.json().catch(() => null);
          showToast(data?.error || "Failed to add the press partner. Please try again.", "error");
        }
      }
    } catch {
      showToast("Connection error.", "error");
    }
  };

  const handleDeletePressLogo = (id: string) => {
    showConfirm({
      title: "Delete Press Partner",
      message: "Are you sure you want to remove this press partner logo?",
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/press-logos?id=${id}`, { method: "DELETE" });
          if (res.ok) {
            setPressLogos(prev => prev.filter(item => item.id !== id));
            if (editingPress?.id === id) resetPressForm();
            showToast("Press partner removed.", "info");
          } else {
            const data = await res.json().catch(() => null);
            showToast(data?.error || "Failed to delete the press partner. Please try again.", "error");
          }
        } catch {
          showToast("Connection error while deleting the press partner.", "error");
        }
      }
    });
  };

  // Swaps the display order with the neighbouring partner and persists both
  // rows; failures roll the local state back and surface a loud error.
  const handleMovePressLogo = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= pressLogos.length) return;

    const current = pressLogos[index];
    const target = pressLogos[targetIndex];

    setPressLogos((prev) => {
      const next = [...prev];
      next[index] = target;
      next[targetIndex] = current;
      return next;
    });

    try {
      const results = await Promise.all([
        fetch("/api/press-logos", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: current.id, order: targetIndex }),
        }),
        fetch("/api/press-logos", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: target.id, order: index }),
        }),
      ]);
      if (results.every((r) => r.ok)) {
        showToast("Press partner order updated.", "success");
      } else {
        setPressLogos((prev) => {
          const next = [...prev];
          next[index] = current;
          next[targetIndex] = target;
          return next;
        });
        showToast("Failed to update the press partner order. Please try again.", "error");
      }
    } catch {
      setPressLogos((prev) => {
        const next = [...prev];
        next[index] = current;
        next[targetIndex] = target;
        return next;
      });
      showToast("Connection error while updating the press partner order.", "error");
    }
  };

  return {
    pressLogos,
    setPressLogos,
    isLoadingPress,
    setIsLoadingPress,
    editingPress,
    setEditingPress,
    newPressName,
    setNewPressName,
    newPressLogoUrl,
    setNewPressLogoUrl,
    newPressLinkUrl,
    setNewPressLinkUrl,
    isUploadingPressImg,
    setIsUploadingPressImg,
    fetchPressLogos,
    handleEditPressLogoClick,
    resetPressForm,
    handlePressImageUpload,
    handleCreatePressLogo,
    handleDeletePressLogo,
    handleMovePressLogo,
    showToast,
    showConfirm,
  };
}
