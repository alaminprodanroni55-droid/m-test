"use client";

import type React from "react";
import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";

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

  const fetchUgcPosts = async () => {
    setIsLoadingUgc(true);
    try {
      const res = await fetch("/api/ugc");
      if (res.ok) {
        const data: AdminUgcPost[] = await res.json();
        setUgcPosts(data);
      }
    } catch {} finally {
      setIsLoadingUgc(false);
    }
  };

  useEffect(() => {
    if (active) void fetchUgcPosts();
  }, [active]);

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
      }
    } catch {} finally {
      setIsUploadingUgcImg(false);
    }
  };

  const handleCreateUgcPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUgcImage || !newUgcUsername || !newUgcProductId) {
      showToast("Please upload a photo, type handle, and link a catalog product.", "error");
      return;
    }

    try {
      const res = await fetch("/api/ugc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: newUgcImage,
          username: newUgcUsername,
          likes: Number(newUgcLikes || 150),
          productId: Number(newUgcProductId),
          instagramUrl: newUgcInstagramUrl,
        }),
      });

      if (res.ok) {
        const newPost: AdminUgcPost = await res.json();
        setUgcPosts(prev => [newPost, ...prev]);
        showToast("Instagram look published live!", "success");
        setNewUgcImage("");
        setNewUgcUsername("@maison.patron");
        setNewUgcLikes(250);
        setNewUgcProductId("");
        setNewUgcInstagramUrl("");
      }
    } catch {}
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
          }
        } catch {}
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
    fetchUgcPosts,
    handleUgcImageUpload,
    handleCreateUgcPost,
    handleDeleteUgcPost,
    showToast,
    showConfirm,
  };
}
