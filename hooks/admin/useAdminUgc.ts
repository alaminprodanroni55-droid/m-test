"use client";

import type React from "react";
import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";
import { useStableCallback } from "@/hooks/useStableCallback";

import type {
  AdminUgcPost
} from "@/types/admin";

export function useAdminUgc({ active }: { active: boolean }) {

  const { showToast, showConfirm } = useFeedback();

  // ----- Instagram UGC -----
  const [ugcPosts, setUgcPosts] = useState<AdminUgcPost[]>([]);
  const [isLoadingUgc, setIsLoadingUgc] = useState(false);
  const [newUgcImage, setNewUgcImage] = useState("");
  const [newUgcUsername, setNewUgcUsername] = useState("@maison.patron");
  const [newUgcInstagramUrl, setNewUgcInstagramUrl] = useState("");
  const [newUgcLikes, setNewUgcLikes] = useState<number | "">(250);
  const [newUgcProductId, setNewUgcProductId] = useState<number | "">("");
  const [isUploadingUgcImg, setIsUploadingUgcImg] = useState(false);
  const [editingUgcPost, setEditingUgcPost] = useState<AdminUgcPost | null>(null);

  const fetchUgcPosts = useStableCallback(async () => {
    setIsLoadingUgc(true);
    try {
      const res = await fetch("/api/ugc");
      if (res.ok) {
        const data: AdminUgcPost[] = await res.json();
        setUgcPosts(data);
      } else {
        showToast("Failed to load Instagram posts.", "error");
      }
    } catch {
      showToast("Connection error while loading Instagram posts.", "error");
    } finally {
      setIsLoadingUgc(false);
    }
  });

  useEffect(() => {
    if (active) void fetchUgcPosts();
  }, [active, fetchUgcPosts]);

  const handleUgcImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingUgcImg(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const result = await res.json();
        setNewUgcImage(result.url);
        showToast("Instagram photo uploaded successfully!", "success");
      } else {
        showToast("Failed to upload the Instagram photo.", "error");
      }
    } catch {
      showToast("Connection error while uploading the Instagram photo.", "error");
    } finally {
      setIsUploadingUgcImg(false);
    }
  };

  const resetUgcForm = () => {
    setEditingUgcPost(null);
    setNewUgcImage("");
    setNewUgcUsername("@maison.patron");
    setNewUgcLikes(250);
    setNewUgcProductId("");
    setNewUgcInstagramUrl("");
  };

  // Populates the form for editing an existing post instead of
  // delete-and-recreate.
  const handleEditUgcPost = (post: AdminUgcPost) => {
    setEditingUgcPost(post);
    setNewUgcImage(post.image);
    setNewUgcUsername(post.username);
    setNewUgcLikes(post.likes);
    setNewUgcProductId(post.productId);
    setNewUgcInstagramUrl(post.instagramUrl || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCreateUgcPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUgcImage || !newUgcUsername || !newUgcProductId) {
      showToast("Please upload a photo, type handle, and link a catalog product.", "error");
      return;
    }

    const payload = {
      image: newUgcImage,
      username: newUgcUsername,
      likes: Number(newUgcLikes || 150),
      productId: Number(newUgcProductId),
      instagramUrl: newUgcInstagramUrl,
    };

    try {
      const res = editingUgcPost
        ? await fetch("/api/ugc", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: editingUgcPost.id, ...payload }),
          })
        : await fetch("/api/ugc", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

      if (res.ok) {
        const savedPost: AdminUgcPost = await res.json();
        setUgcPosts(prev =>
          editingUgcPost
            ? prev.map(p => (p.id === savedPost.id ? savedPost : p))
            : [savedPost, ...prev]
        );
        showToast(
          editingUgcPost ? "Instagram look updated." : "Instagram look published live!",
          "success"
        );
        resetUgcForm();
      } else {
        const errorData = await res.json().catch(() => null);
        showToast(errorData?.error || "Failed to save the Instagram look.", "error");
      }
    } catch {
      showToast("Connection error while saving the Instagram look.", "error");
    }
  };

  const handleDeleteUgcPost = (id: string) => {
    showConfirm({
      title: "Delete Instagram Look",
      message: "Are you sure you want to remove this photo from the UGC gallery?",
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/ugc?id=${id}`, { method: "DELETE" });
          if (res.ok) {
            setUgcPosts(prev => prev.filter(p => p.id !== id));
            showToast("Instagram photo removed.", "info");
          } else {
            showToast("Failed to delete the Instagram photo.", "error");
          }
        } catch {
          showToast("Connection error while deleting the Instagram photo.", "error");
        }
      }
    });
  };

  return {
    ugcPosts,
    setUgcPosts,
    isLoadingUgc,
    setIsLoadingUgc,
    newUgcImage,
    setNewUgcImage,
    newUgcUsername,
    setNewUgcUsername,
    newUgcInstagramUrl,
    setNewUgcInstagramUrl,
    newUgcLikes,
    setNewUgcLikes,
    newUgcProductId,
    setNewUgcProductId,
    isUploadingUgcImg,
    setIsUploadingUgcImg,
    editingUgcPost,
    fetchUgcPosts,
    handleEditUgcPost,
    resetUgcForm,
    handleUgcImageUpload,
    handleCreateUgcPost,
    handleDeleteUgcPost,
    showToast,
    showConfirm,
  };
}
