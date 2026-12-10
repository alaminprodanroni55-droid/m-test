"use client";

import type React from "react";
import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";

import type {
  AdminLookbook
} from "@/types/admin";

export function useAdminLookbook({ active }: { active: boolean }) {

  const { showToast, showConfirm } = useFeedback();

  // ----- Lookbook -----
  const [lookbookList, setLookbookList] = useState<AdminLookbook[]>([]);
  const [isLoadingLookbook, setIsLoadingLookbook] = useState(false);
  const [newLookTitle, setNewLookTitle] = useState("");
  const [newLookCategory, setNewLookCategory] = useState("Editorial");
  const [newLookDescription, setNewLookDescription] = useState("");
  const [newLookDesignerNote, setNewLookDesignerNote] = useState("");
  const [newLookImage, setNewLookImage] = useState("");
  const [selectedLookProductIds, setSelectedLookProductIds] = useState<number[]>([]);
  const [isUploadingLookImg, setIsUploadingLookImg] = useState(false);

  const fetchLookbooks = async () => {
    setIsLoadingLookbook(true);
    try {
      const res = await fetch("/api/lookbook");
      if (res.ok) {
        const data: AdminLookbook[] = await res.json();
        setLookbookList(data);
      }
    } catch {} finally {
      setIsLoadingLookbook(false);
    }
  };

  useEffect(() => {
    if (active) void fetchLookbooks();
  }, [active]);

  const handleLookbookImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingLookImg(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const result = await res.json();
        setNewLookImage(result.url);
        showToast("Lookbook cover photo uploaded successfully!", "success");
      }
    } catch {} finally {
      setIsUploadingLookImg(false);
    }
  };

  const handleCreateLookbook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLookTitle || !newLookDescription || !newLookImage || selectedLookProductIds.length === 0) {
      showToast("Please complete form and select at least 1 tagged product.", "error");
      return;
    }

    try {
      const res = await fetch("/api/lookbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newLookTitle,
          category: newLookCategory,
          description: newLookDescription,
          designerNote: newLookDesignerNote,
          image: newLookImage,
          productIds: selectedLookProductIds,
        }),
      });

      if (res.ok) {
        const newLook: AdminLookbook = await res.json();
        setLookbookList(prev => [newLook, ...prev]);
        showToast("New Lookbook published live!", "success");
        setNewLookTitle("");
        setNewLookDescription("");
        setNewLookDesignerNote("");
        setNewLookImage("");
        setSelectedLookProductIds([]);
      }
    } catch {}
  };

  const handleDeleteLookbook = (id: string) => {
    showConfirm({
      title: "Delete Lookbook Editorial",
      message: "Are you sure you want to remove this look?",
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/lookbook?id=${id}`, { method: "DELETE" });
          if (res.ok) {
            setLookbookList(prev => prev.filter(l => l.id !== id));
            showToast("Lookbook editorial removed.", "info");
          }
        } catch {}
      }
    });
  };

  const toggleProductSelection = (id: number) => {
    setSelectedLookProductIds(prev =>
      prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]
    );
  };

  return {
    lookbookList,
    setLookbookList,
    isLoadingLookbook,
    setIsLoadingLookbook,
    newLookTitle,
    setNewLookTitle,
    newLookCategory,
    setNewLookCategory,
    newLookDescription,
    setNewLookDescription,
    newLookDesignerNote,
    setNewLookDesignerNote,
    newLookImage,
    setNewLookImage,
    selectedLookProductIds,
    setSelectedLookProductIds,
    isUploadingLookImg,
    setIsUploadingLookImg,
    fetchLookbooks,
    handleLookbookImageUpload,
    handleCreateLookbook,
    handleDeleteLookbook,
    toggleProductSelection,
    showToast,
    showConfirm,
  };
}
