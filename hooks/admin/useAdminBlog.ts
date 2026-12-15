"use client";

import type React from "react";
import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";
import { useStableCallback } from "@/hooks/useStableCallback";

import type {
  AdminBlogPost
} from "@/types/admin";

export function useAdminBlog({ active }: { active: boolean }) {

  const { showToast, showConfirm } = useFeedback();

  // ----- Blog -----
  const [blogPosts, setBlogPosts] = useState<AdminBlogPost[]>([]);
  const [isLoadingBlog, setIsLoadingBlog] = useState(false);
  const [isBlogModalOpen, setIsBlogModalOpen] = useState(false);
  const [blogTitle, setBlogTitle] = useState("");
  const [blogCategory, setBlogCategory] = useState("");
  const [blogExcerpt, setBlogExcerpt] = useState("");
  const [blogContent, setBlogContent] = useState("");
  const [blogImage, setBlogImage] = useState("");
  const [blogStatus, setBlogStatus] = useState<"Draft" | "Published">("Published");
  const [isUploadingBlogImg, setIsUploadingBlogImg] = useState(false);
  const [editingBlog, setEditingBlog] = useState<AdminBlogPost | null>(null);
  const [blogBlocks, setBlogBlocks] = useState<{ type: "title" | "paragraph" | "bullet" | "quote" | "image"; content: string; bullets?: string[] }[]>([
    { type: "paragraph", content: "" }
  ]);

  const fetchBlogPosts = useStableCallback(async () => {
    setIsLoadingBlog(true);
    try {
      const res = await fetch("/api/blog");
      if (res.ok) {
        const data: AdminBlogPost[] = await res.json();
        setBlogPosts(data);
      } else {
        showToast("Failed to load journal articles.", "error");
      }
    } catch {
      showToast("Connection error while loading journal articles.", "error");
    } finally {
      setIsLoadingBlog(false);
    }
  });

  useEffect(() => {
    if (active) void fetchBlogPosts();
  }, [active, fetchBlogPosts]);

  // Same dual-format detection as gateways: JSON blocks or legacy plain text.
  const handleEditBlogPost = (post: AdminBlogPost) => {
    setEditingBlog(post);
    setBlogTitle(post.title);
    setBlogCategory(post.category);
    setBlogExcerpt(post.excerpt);
    setBlogImage(post.image);
    setBlogStatus(post.status === "Draft" ? "Draft" : "Published");

    if (post.content && post.content.trim().startsWith("[")) {
      try {
        setBlogBlocks(JSON.parse(post.content));
      } catch {
        setBlogContent(post.content);
      }
    } else {
      setBlogContent(post.content || "");
      setBlogBlocks([{ type: "paragraph", content: post.content || "" }]);
    }

    setIsBlogModalOpen(true);
  };

  const resetBlogForm = () => {
    setEditingBlog(null);
    setBlogTitle("");
    setBlogCategory("");
    setBlogExcerpt("");
    setBlogContent("");
    setBlogImage("");
    setBlogStatus("Published");
    setBlogBlocks([{ type: "paragraph", content: "" }]);
  };

  const handleCreateBlogPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blogTitle.trim() || !blogCategory.trim() || !blogExcerpt.trim() || !blogImage.trim()) {
      showToast("Please complete article title, category, excerpt and cover image.", "error");
      return;
    }

    const hasBlocksContent = blogBlocks.some(b => b.content?.trim() || (b.bullets && b.bullets.some(bull => bull.trim())));
    const finalContent = hasBlocksContent
      ? JSON.stringify(blogBlocks.filter(b => b.content?.trim() || (b.bullets && b.bullets.some(bull => bull.trim()))))
      : blogContent.trim();

    try {
      if (editingBlog) {
        const res = await fetch("/api/blog", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingBlog.id,
            title: blogTitle,
            category: blogCategory,
            excerpt: blogExcerpt,
            content: finalContent,
            image: blogImage,
            status: blogStatus,
          }),
        });

        if (res.ok) {
          const updatedPost: AdminBlogPost = await res.json();
          setBlogPosts(prev => prev.map(p => p.id === editingBlog.id ? updatedPost : p));
          showToast(blogStatus === "Draft" ? "Article saved as draft." : "Blog article updated successfully.", "success");
          resetBlogForm();
          setIsBlogModalOpen(false);
        } else {
          showToast("Failed to update the article. Please check the fields and try again.", "error");
        }
      } else {
        const res = await fetch("/api/blog", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: blogTitle,
            category: blogCategory,
            excerpt: blogExcerpt,
            content: finalContent,
            image: blogImage,
            status: blogStatus,
          }),
        });

        if (res.ok) {
          const newPost: AdminBlogPost = await res.json();
          setBlogPosts(prev => [newPost, ...prev]);
          showToast(blogStatus === "Draft" ? "Article saved as draft." : "Blog article published to Maison Journal.", "success");
          resetBlogForm();
          setIsBlogModalOpen(false);
        } else {
          showToast("Failed to publish the article. Please check the fields and try again.", "error");
        }
      }
    } catch {
      showToast("Connection error.", "error");
    }
  };

  const handleBlogImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingBlogImg(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const result = await res.json();
        setBlogImage(result.url);
        showToast("Blog banner uploaded successfully!", "success");
      } else {
        showToast("Failed to upload the cover image.", "error");
      }
    } catch {
      showToast("Connection error while uploading the cover image.", "error");
    } finally {
      setIsUploadingBlogImg(false);
    }
  };

  const handleDeleteBlogPost = (id: string) => {
    showConfirm({
      title: "Delete Blog Post",
      message: "Are you sure you want to permanently remove this article?",
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/blog?id=${id}`, { method: "DELETE" });
          if (res.ok) {
            setBlogPosts(prev => prev.filter(post => post.id !== id));
            showToast("Article deleted successfully.", "success");
          } else {
            showToast("Failed to delete the article.", "error");
          }
        } catch {
          showToast("Connection error while deleting the article.", "error");
        }
      }
    });
  };

  return {
    blogPosts,
    setBlogPosts,
    isLoadingBlog,
    setIsLoadingBlog,
    isBlogModalOpen,
    setIsBlogModalOpen,
    blogTitle,
    setBlogTitle,
    blogCategory,
    setBlogCategory,
    blogExcerpt,
    setBlogExcerpt,
    blogContent,
    setBlogContent,
    blogImage,
    setBlogImage,
    blogStatus,
    setBlogStatus,
    isUploadingBlogImg,
    setIsUploadingBlogImg,
    editingBlog,
    setEditingBlog,
    blogBlocks,
    setBlogBlocks,
    fetchBlogPosts,
    handleEditBlogPost,
    resetBlogForm,
    handleCreateBlogPost,
    handleBlogImageUpload,
    handleDeleteBlogPost,
    showToast,
    showConfirm,
  };
}
