"use client";

import type React from "react";
import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";
import { useStableCallback } from "@/hooks/useStableCallback";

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
  const [editingLook, setEditingLook] = useState<AdminLookbook | null>(null);

  const fetchLookbooks = useStableCallback(async () => {
    setIsLoadingLookbook(true);
    try {
      const res = await fetch("/api/lookbook");
      if (res.ok) {
        const data: AdminLookbook[] = await res.json();
        setLookbookList(data);
      } else {
        showToast("Failed to load the lookbook.", "error");
      }
    } catch {
      showToast("Connection error while loading the lookbook.", "error");
    } finally {
      setIsLoadingLookbook(false);
    }
  });

  useEffect(() => {
    if (active) void fetchLookbooks();
  }, [active, fetchLookbooks]);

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
      } else {
        showToast("Failed to upload the cover photo.", "error");
      }
    } catch {
      showToast("Connection error while uploading the cover photo.", "error");
    } finally {
      setIsUploadingLookImg(false);
    }
  };

  const resetLookForm = () => {
    setEditingLook(null);
    setNewLookTitle("");
    setNewLookCategory("Editorial");
    setNewLookDescription("");
    setNewLookDesignerNote("");
    setNewLookImage("");
    setSelectedLookProductIds([]);
  };

  // Populates the form for editing an existing editorial instead of
  // delete-and-recreate.
  const handleEditLookbook = (look: AdminLookbook) => {
    setEditingLook(look);
    setNewLookTitle(look.title);
    setNewLookCategory(look.category);
    setNewLookDescription(look.description);
    setNewLookDesignerNote(look.designerNote || "");
    setNewLookImage(look.image);
    setSelectedLookProductIds(Array.isArray(look.productIds) ? [...look.productIds] : []);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCreateLookbook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLookTitle || !newLookDescription || !newLookImage || selectedLookProductIds.length === 0) {
      showToast("Please complete form and select at least 1 tagged product.", "error");
      return;
    }

    const payload = {
      title: newLookTitle,
      category: newLookCategory,
      description: newLookDescription,
      designerNote: newLookDesignerNote,
      image: newLookImage,
      productIds: selectedLookProductIds,
    };

    try {
      const res = editingLook
        ? await fetch("/api/lookbook", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: editingLook.id, ...payload }),
          })
        : await fetch("/api/lookbook", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

      if (res.ok) {
        const savedLook: AdminLookbook = await res.json();
        setLookbookList(prev =>
          editingLook
            ? prev.map(l => (l.id === savedLook.id ? savedLook : l))
            : [savedLook, ...prev]
        );
        showToast(
          editingLook ? "Lookbook editorial updated." : "New Lookbook published live!",
          "success"
        );
        resetLookForm();
      } else {
        const errorData = await res.json().catch(() => null);
        showToast(errorData?.error || "Failed to save the lookbook editorial.", "error");
      }
    } catch {
      showToast("Connection error while saving the lookbook editorial.", "error");
    }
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
          } else {
            showToast("Failed to delete the lookbook editorial.", "error");
          }
        } catch {
          showToast("Connection error while deleting the lookbook editorial.", "error");
        }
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
    editingLook,
    fetchLookbooks,
    handleEditLookbook,
    resetLookForm,
    handleLookbookImageUpload,
    handleCreateLookbook,
    handleDeleteLookbook,
    toggleProductSelection,
    showToast,
    showConfirm,
  };
}
