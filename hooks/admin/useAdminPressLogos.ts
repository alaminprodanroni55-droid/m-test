"use client";

import type React from "react";
import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";

import type {
  AdminPressLogo
} from "@/types/admin";

export function useAdminPressLogos({ active }: { active: boolean }) {

  const { showToast, showConfirm } = useFeedback();

  // ----- Press logos -----
  const [pressLogos, setPressLogos] = useState<AdminPressLogo[]>([]);
  const [isLoadingPress, setIsLoadingPress] = useState(false);
  const [newPressName, setNewPressName] = useState("");
  const [newPressLogoUrl, setNewPressLogoUrl] = useState("");
  const [newPressLinkUrl, setNewPressLinkUrl] = useState("");
  const [isUploadingPressImg, setIsUploadingPressImg] = useState(false);

  const fetchPressLogos = async () => {
    setIsLoadingPress(true);
    try {
      const res = await fetch("/api/press-logos");
      if (res.ok) {
        const data: AdminPressLogo[] = await res.json();
        setPressLogos(data);
      }
    } catch {} finally {
      setIsLoadingPress(false);
    }
  };

  useEffect(() => {
    if (active) void fetchPressLogos();
  }, [active]);

  const handlePressImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingPressImg(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const result = await res.json();
        setNewPressLogoUrl(result.url);
        showToast("Logo image uploaded successfully!", "success");
      }
    } catch {} finally {
      setIsUploadingPressImg(false);
    }
  };

  const handleCreatePressLogo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPressName) {
      showToast("Please enter brand or publication name.", "error");
      return;
    }
    try {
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
        setNewPressName(""); setNewPressLogoUrl(""); setNewPressLinkUrl("");
      }
    } catch {}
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
            showToast("Press partner removed.", "info");
          }
        } catch {}
      }
    });
  };

  return {
    pressLogos,
    setPressLogos,
    isLoadingPress,
    setIsLoadingPress,
    newPressName,
    setNewPressName,
    newPressLogoUrl,
    setNewPressLogoUrl,
    newPressLinkUrl,
    setNewPressLinkUrl,
    isUploadingPressImg,
    setIsUploadingPressImg,
    fetchPressLogos,
    handlePressImageUpload,
    handleCreatePressLogo,
    handleDeletePressLogo,
    showToast,
    showConfirm,
  };
}
