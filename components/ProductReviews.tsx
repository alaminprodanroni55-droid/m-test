// components/ProductReviews.tsx
// Manages the product review section, enabling customers to submit ratings,
// attach images or video links, and vote on helpful reviews. It also displays
// verified patron badges, a rating distribution chart, preloads initial reviews
// for instantaneous rendering, and supports an optional media-only filter.

"use client";

import { ApiError, postJson } from "@/lib/api/client";
import { ReviewCreatedResponseSchema } from "@/lib/api/schemas";
import type { ReviewSubmitRequest } from "@/lib/api/schemas";
import React, { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";
import { useSession } from "next-auth/react";
import { Star, ThumbsUp, Check, Search, Camera, MessageSquare, X, Video, Link as LinkIcon, UserCheck, Sparkles } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";
import { VideoEmbed } from "@/components/ui/VideoEmbed";
import { useTranslation } from "@/context/LanguageContext";

import { useStableCallback } from "@/hooks/useStableCallback";
import SmartImage from "@/components/ui/SmartImage";
interface Review {
  id: string;
  author: string;
  avatar?: string | null;
  rating: number;
  date: string;
  title: string;
  content: string;
  verified: boolean;
  helpfulCount: number;
  images?: string[];
  videos?: string[];
  response?: string | null;
}

interface ProductReviewsProps {
  productId: number;
  initialRating: number;
  initialReviewsCount: number;
  initialReviews?: Review[];
}

// Transforms a date string into a human-readable relative format.
// Falls back to a full locale date if the timestamp is older than 30 days.
function formatRelativeTime(dateString: string, language: string, t: (path: string, fallback?: string) => string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffInMs = now.getTime() - date.getTime();
  const diffInSecs = Math.floor(diffInMs / 1000);
  const diffInMins = Math.floor(diffInSecs / 60);
  const diffInHours = Math.floor(diffInMins / 60);
  const diffInDays = Math.floor(diffInHours / 24);

  if (diffInDays > 30) {
    return date.toLocaleDateString(language === "bn" ? "bn-BD" : language === "ar" ? "ar-EG" : "en-US", { year: "numeric", month: "long", day: "numeric" });
  }
  if (diffInSecs < 60) return t("pdpComm.reviews.justNow", "just now");
  if (diffInMins < 60) return t("pdpComm.reviews.minsAgo", "{n}m ago").replace("{n}", String(diffInMins));
  if (diffInHours < 24) return t("pdpComm.reviews.hoursAgo", "{n}h ago").replace("{n}", String(diffInHours));
  return t("pdpComm.reviews.daysAgo", "{n}d ago").replace("{n}", String(diffInDays));
}

// Renders a video player based on the provided URL.
// Supports direct MP4 files, YouTube (including Shorts), Vimeo, Instagram Reels, Facebook, and TikTok.
function renderUniversalVideoPlayer(url: string, t: (path: string, fallback?: string) => string) {
  if (!url) return null;
  const cleanUrl = url.trim();

  const isDirectFile =
    /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(cleanUrl) ||
    cleanUrl.includes("supabase.co/storage") ||
    cleanUrl.includes("res.cloudinary.com");

  if (isDirectFile) {
    return (
      <video
        src={cleanUrl}
        controls
        autoPlay
        playsInline
        className="max-w-full max-h-[80vh] rounded-2xl shadow-2xl border border-white/10"
      />
    );
  }

  const ytMatch = cleanUrl.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/ ]{11})/i);
  const ytShortsMatch = cleanUrl.match(/youtube\.com\/shorts\/([^"&?\/ ]{11})/i);
  const ytId = ytShortsMatch ? ytShortsMatch[1] : (ytMatch ? ytMatch[1] : null);

  if (ytId) {
    return (
      <VideoEmbed
        src={`https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1`}
        title={t("pdpComm.reviews.ytTitle", "YouTube Video Review")}
        allow="autoplay; encrypted-media; picture-in-picture"
        fallbackHref={cleanUrl}
        className="w-full h-[75vh] max-w-3xl rounded-2xl border border-white/10 shadow-2xl"
      />
    );
  }

  const vimeoMatch = cleanUrl.match(/vimeo\.com\/(?:.*\/)?([0-9]+)/i);
  if (vimeoMatch && vimeoMatch[1]) {
    return (
      <VideoEmbed
        src={`https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`}
        title={t("pdpComm.reviews.vimeoTitle", "Vimeo Video Review")}
        allow="autoplay; fullscreen; picture-in-picture"
        fallbackHref={cleanUrl}
        className="w-full h-[75vh] max-w-3xl rounded-2xl border border-white/10 shadow-2xl"
      />
    );
  }

  const igMatch = cleanUrl.match(/instagram\.com\/(?:p|reel|reels|tv)\/([A-Za-z0-9_-]+)/i);
  if (igMatch && igMatch[1]) {
    return (
      <VideoEmbed
        src={`https://www.instagram.com/p/${igMatch[1]}/embed`}
        title={t("pdpComm.reviews.igTitle", "Instagram Reel Review")}
        fallbackHref={cleanUrl}
        className="w-full h-[75vh] max-w-md rounded-2xl border border-white/10 shadow-2xl bg-black"
      />
    );
  }

  if (cleanUrl.includes("facebook.com") || cleanUrl.includes("fb.watch")) {
    const fbEmbedUrl = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(cleanUrl)}&show_text=false&autoplay=true`;
    return (
      <VideoEmbed
        src={fbEmbedUrl}
        title={t("pdpComm.reviews.fbTitle", "Facebook Video Review")}
        allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
        fallbackHref={cleanUrl}
        className="w-full h-[75vh] max-w-2xl rounded-2xl border border-white/10 shadow-2xl bg-black"
      />
    );
  }

  const tiktokMatch = cleanUrl.match(/tiktok\.com\/@[^\/]+\/video\/(\d+)/i);
  if (tiktokMatch && tiktokMatch[1]) {
    return (
      <VideoEmbed
        src={`https://www.tiktok.com/embed/v2/${tiktokMatch[1]}`}
        title={t("pdpComm.reviews.tiktokTitle", "TikTok Video Review")}
        fallbackHref={cleanUrl}
        className="w-full h-[75vh] max-w-md rounded-2xl border border-white/10 shadow-2xl bg-black"
      />
    );
  }

  // Fallback for unrecognized video URLs – provide a direct external link.
  return (
    <div className="flex flex-col items-center justify-center gap-4 bg-[var(--card-bg)] border border-[var(--gold)]/40 p-8 rounded-3xl max-w-md text-center shadow-2xl animate-fadein font-sans">
      <Video size={40} className="text-[var(--gold)] animate-pulse" />
      <div>
        <h4 className="font-serif text-base font-bold text-[var(--text)]">{t("pdpComm.reviews.externalTitle", "External Social Video Stream")}</h4>
        <p className="text-xs text-[var(--muted)] mt-1 font-light leading-relaxed">
          {t("pdpComm.reviews.externalDesc", "This video is hosted on an external social network. Click below to launch the video stream.")}
        </p>
      </div>
      <a
        href={cleanUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="px-6 py-3 bg-[var(--gold)] text-black hover:bg-white text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-lg active:scale-95"
      >
        {t("pdpComm.reviews.externalLaunch", "Launch External Stream \u2197")}
      </a>
    </div>
  );
}

export function ProductReviews({
  productId,
  initialRating,
  initialReviews = [],
}: ProductReviewsProps) {
  const { data: session } = useSession();
  const { showToast } = useFeedback();

  const { t, language } = useTranslation();

  // Instant zero-delay paint with preloaded server reviews
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [isClient, setIsClient] = useState(false);
  const [activeMedia, setActiveMedia] = useState<{ type: "image" | "video"; url: string } | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const [mediaOnlyFilter, setMediaOnlyFilter] = useState(false);
  const [sortBy, setSortBy] = useState<"recent" | "highest" | "lowest">("recent");
  const [votedReviews, setVotedReviews] = useState<Set<string>>(new Set());

  // Synchronize state if preloaded initial reviews update via parent props
  useEffect(() => {
    if (initialReviews && initialReviews.length > 0) {
      setReviews((prev) => (prev.length === 0 ? initialReviews : prev));
    }
  }, [initialReviews]);

  // Load previous helpful votes from localStorage to prevent duplicate votes
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("atelier_voted_reviews");
        if (stored) {
          setVotedReviews(new Set(JSON.parse(stored)));
        }
      } catch (_e) {}
    }
  }, []);

  // Form state for submitting a new review.
  const [formOpen, setFormOpen] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newAuthor, setNewAuthor] = useState("");
  const [newAvatar, setNewAvatar] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");

  // Attachment states (images and video links).
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [uploadedVideos, setUploadedVideos] = useState<string[]>([]);
  const [showVideoInput, setShowVideoInput] = useState(false);
  const [videoUrlInput, setVideoUrlInput] = useState("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Pre-fill author and avatar from the session or patron profile.
  const loadPatronProfile = useStableCallback(async () => {

      if (session?.user) {
        if (session.user.name && !newAuthor) setNewAuthor(session.user.name);
        if (session.user.image && !newAvatar) setNewAvatar(session.user.image);

        try {
          const res = await fetch("/api/patron");
          if (res.ok) {
            const patronData = await res.json();
            if (patronData.name) setNewAuthor(patronData.name);
            if (patronData.image) setNewAvatar(patronData.image);
          }
        } catch (e) {
          console.warn("[ProductReviews] Failed to load patron profile data:", e);
        }
      }
  });

  useEffect(() => {
    void loadPatronProfile();
  }, [loadPatronProfile, session]);

  // Fetch full live reviews in background while preloaded reviews are already rendered
  useEffect(() => {
    setIsClient(true);
    const loadReviews = async () => {
      try {
        const response = await fetch(`/api/reviews?productId=${productId}`);
        if (response.ok) {
          const data = await response.json();
          if (Array.isArray(data)) {
            setReviews(data);
          }
        }
      } catch (err) {
        console.error("Failed to load reviews:", err);
      }
    };
    void loadReviews();
  }, [productId]);

  // Compute the average rating based on fetched reviews.
  const computedAverageRating = useMemo(() => {
    if (reviews.length === 0) return initialRating || 5.0;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return Math.round((sum / reviews.length) * 10) / 10;
  }, [reviews, initialRating]);

  // Generate a distribution of ratings (1–5 stars) for the breakdown chart.
  const ratingDistribution = useMemo(() => {
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r) => {
      const rate = Math.round(r.rating) as keyof typeof distribution;
      if (distribution[rate] !== undefined) distribution[rate]++;
    });
    return distribution;
  }, [reviews]);

  // Apply search, rating filter, media-only filter, and sorting to the review list.
  const processedReviews = useMemo(() => {
    let list = [...reviews];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(query) ||
          r.content.toLowerCase().includes(query) ||
          r.author.toLowerCase().includes(query)
      );
    }

    if (ratingFilter !== null) list = list.filter((r) => Math.round(r.rating) === ratingFilter);

    if (mediaOnlyFilter) {
      list = list.filter(
        (r) =>
          (r.images && r.images.length > 0) ||
          (r.videos && r.videos.length > 0)
      );
    }

    if (sortBy === "recent") list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    else if (sortBy === "highest") list.sort((a, b) => b.rating - a.rating);
    else if (sortBy === "lowest") list.sort((a, b) => a.rating - b.rating);

    return list;
  }, [reviews, searchQuery, ratingFilter, mediaOnlyFilter, sortBy]);

  // Handles the upload of image files (client-side compression is handled by the API).
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);
    const validFiles = fileArray.filter((f) => f.size <= 5 * 1024 * 1024);

    if (validFiles.length < fileArray.length) {
      showToast(t("pdpComm.reviews.toastOverLimit", "Some photos exceeded 5MB limit and were skipped."), "error");
    }

    if (validFiles.length === 0) return;

    setIsUploadingImage(true);
    showToast(t("pdpComm.reviews.toastUploading", "Uploading {count} photo(s)...").replace("{count}", String(validFiles.length)), "info");

    try {
      const uploadPromises = validFiles.map(async (file) => {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: formData });
        if (res.ok) {
          const result = await res.json();
          return result.url as string;
        }
        return null;
      });

      const uploadedUrls = (await Promise.all(uploadPromises)).filter(Boolean) as string[];

      if (uploadedUrls.length > 0) {
        setUploadedImages((prev) => [...prev, ...uploadedUrls]);
        showToast(t("pdpComm.reviews.toastPhotosAttached", "{count} photo(s) attached successfully!").replace("{count}", String(uploadedUrls.length)), "success");
      }
    } catch (_err) {
      showToast(t("pdpComm.reviews.toastUploadError", "Upload connection error."), "error");
    } finally {
      setIsUploadingImage(false);
      e.target.value = "";
    }
  };

  // Adds a video link to the attachments list.
  const handleAddVideoLink = () => {
    if (!videoUrlInput.trim()) {
      showToast(t("pdpComm.reviews.toastVideoInvalid", "Please paste a valid video URL."), "error");
      return;
    }

    setUploadedVideos((prev) => [...prev, videoUrlInput.trim()]);
    setVideoUrlInput("");
    setShowVideoInput(false);
    showToast(t("pdpComm.reviews.toastVideoAttached", "Video link attached to review!"), "success");
  };

  // Marks a review as helpful via the API and updates the local state.
  const handleHelpfulVote = async (reviewId: string) => {
    if (votedReviews.has(reviewId)) {
      showToast(t("pdpComm.reviews.toastAlreadyVoted", "You have already voted on this review."), "info");
      return;
    }
    try {
      const response = await fetch(`/api/reviews?reviewId=${reviewId}`, { method: "PATCH" });
      if (response.ok) {
        setReviews((prev) =>
          prev.map((r) => (r.id === reviewId ? { ...r, helpfulCount: r.helpfulCount + 1 } : r))
        );
        setVotedReviews((prev) => {
          const next = new Set(prev);
          next.add(reviewId);
          if (typeof window !== "undefined") {
            localStorage.setItem("atelier_voted_reviews", JSON.stringify(Array.from(next)));
          }
          return next;
        });
        showToast(t("pdpComm.reviews.toastFeedbackThanks", "Feedback registered. Thank you."), "success");
      } else if (response.status === 409) {
        // Server-side vote dedup (httpOnly cookie) rejected a repeat vote.
        setVotedReviews((prev) => {
          const next = new Set(prev);
          next.add(reviewId);
          if (typeof window !== "undefined") {
            localStorage.setItem("atelier_voted_reviews", JSON.stringify(Array.from(next)));
          }
          return next;
        });
        showToast(t("pdpComm.reviews.toastAlreadyVoted", "You have already voted on this review."), "info");
      }
    } catch (_err) {
      showToast(t("pdpComm.reviews.toastError", "Something went wrong."), "error");
    }
  };

  // Submits a new review to the API and prepends it to the list on success.
  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAuthor.trim() || !newTitle.trim() || !newContent.trim()) {
      showToast(t("pdpComm.reviews.toastFieldsRequired", "Please complete all required fields before submitting."), "error");
      return;
    }

    try {
      const created = await postJson("/api/reviews", ReviewCreatedResponseSchema, {
        productId,
        author: newAuthor,
        avatar: newAvatar.trim() ? newAvatar.trim() : session?.user?.image || null,
        rating: newRating,
        title: newTitle,
        content: newContent,
        images: uploadedImages.length > 0 ? uploadedImages : null,
        videos: uploadedVideos.length > 0 ? uploadedVideos : null,
      } satisfies ReviewSubmitRequest);
      const newlyCreated: Review = {
        ...created,
        images: created.images ?? undefined,
        videos: created.videos ?? undefined,
      };
      setReviews((prev) => [newlyCreated, ...prev]);

      if (newlyCreated.verified && created.status !== "Pending") {
        showToast(t("pdpComm.reviews.toastVerified", "Review submitted with Verified Patron Badge!"), "success");
      } else if (created.status === "Pending") {
        showToast(
          t("pdpComm.reviews.toastPendingApproval", "Review submitted! It will appear once our team approves it."),
          "success"
        );
      } else {
        showToast(t("pdpComm.reviews.toastSubmitted", "Review submitted successfully!"), "success");
      }

      setNewTitle("");
      setNewContent("");
      setUploadedImages([]);
      setUploadedVideos([]);
      setFormOpen(false);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : t("pdpComm.reviews.toastError", "Something went wrong."), "error");
    }
  };

  return (
    <div className="mt-20 border-t border-[var(--border)] pt-16 font-sans">
      <div className="text-left mb-10">
        <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-semibold">{t("pdpComm.reviews.tag", "Client Feedback")}</span>
        <h2 className="text-2xl md:text-3xl font-normal font-serif text-[var(--text)] tracking-wide">{t("pdpComm.reviews.title", "Patron Correspondence")}</h2>
        <div className="luxe-hairline w-10 mt-4" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Sidebar displaying overall rating and distribution breakdown. */}
        <div className="lg:col-span-4 bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl p-6 shadow-sm text-left">
          <span className="text-sm font-serif text-[var(--text)] block uppercase tracking-wider mb-4 font-semibold">{t("pdpComm.reviews.overall", "Overall Experience")}</span>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-4xl font-serif font-bold text-[var(--text)]">{computedAverageRating}</span>
            <span className="text-xs text-[var(--muted)]">{t("pdpComm.reviews.outOf5", "out of 5.0")}</span>
          </div>
          <div className="flex items-center gap-1 mb-6">
            {[...Array(5)].map((_, i) => (
              <Star key={i} size={16} className="text-[var(--gold)]" fill={i < Math.round(computedAverageRating) ? "currentColor" : "none"} />
            ))}
            <span className="text-xs text-[var(--muted)] font-semibold ml-2">{t("pdpComm.reviews.verifiedCount", "({count} verified reviews)").replace("{count}", String(reviews.length))}</span>
          </div>

          <div className="flex flex-col gap-2.5 mb-6">
            {([5, 4, 3, 2, 1] as const).map((stars) => {
              const count = ratingDistribution[stars] || 0;
              const percent = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
              return (
                <button
                  key={stars}
                  onClick={() => setRatingFilter(ratingFilter === stars ? null : stars)}
                  className={`flex items-center gap-3 w-full group text-left transition-colors p-1 rounded hover:bg-[var(--bg)]/10 cursor-pointer ${
                    ratingFilter === stars ? "bg-[var(--gold)]/10 text-[var(--gold)] font-medium" : ""
                  }`}
                >
                  <span className="text-xs text-[var(--text)] font-semibold w-3 flex justify-end">{stars}</span>
                  <Star size={12} className="text-[var(--gold)] flex-shrink-0" fill="currentColor" />
                  <div className="flex-1 h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
                    <div style={{ width: `${percent}%` }} className="h-full bg-[var(--gold)] rounded-full transition-all duration-500" />
                  </div>
                  <span className="text-[10px] text-[var(--muted)] w-8 text-right font-medium">{count}</span>
                </button>
              );
            })}
          </div>

          {ratingFilter && (
            <button onClick={() => setRatingFilter(null)} className="text-[10px] text-red-500 uppercase tracking-widest font-semibold hover:underline mb-4 block">
              {t("pdpComm.reviews.clearFilter", "Clear rating filter")}
            </button>
          )}

          <button
            onClick={() => setFormOpen(!formOpen)}
            className="w-full py-3 bg-[var(--gold)] border border-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] font-sans text-[10px] font-bold tracking-[0.2em] uppercase transition-all duration-300 rounded-xl cursor-pointer"
          >
            {formOpen ? t("pdpComm.reviews.closeCta", "Close Review Form") : t("pdpComm.reviews.writeCta", "Write a Correspondence")}
          </button>
        </div>

        {/* Main section: review list and filter controls. */}
        <div className="lg:col-span-8 flex flex-col gap-6 text-left">
          {/* Filter bar with search, media-only toggle, and sort dropdown. */}
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between border-b border-[var(--border)] pb-4">
            <div className="relative w-full sm:max-w-xs">
              <input
                type="text"
                placeholder={t("pdpComm.reviews.searchPlaceholder", "Search feedback...")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[var(--card-bg)] border border-[var(--border)] px-3 py-2 pl-9 rounded-xl text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-light"
              />
              <Search size={12} className="absolute left-3.5 top-3 text-[var(--muted)]" />
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end flex-wrap">
              <button
                type="button"
                onClick={() => setMediaOnlyFilter(!mediaOnlyFilter)}
                className={`px-3 py-1.5 rounded-xl text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${
                  mediaOnlyFilter
                    ? "bg-[var(--gold)] text-black shadow-md font-black"
                    : "bg-[var(--card-bg)] text-[var(--text)]/70 hover:text-[var(--gold)] border border-[var(--border)]"
                }`}
              >
                <Camera size={12} /> {mediaOnlyFilter ? t("pdpComm.reviews.mediaOnlyActive", "Media Only (Active)") : t("pdpComm.reviews.mediaOnly", "Photos & Videos Only")}
              </button>

              <span className="text-[10px] uppercase tracking-wider text-[var(--muted)] font-semibold">{t("pdpComm.reviews.sortLabel", "Sort:")}</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "recent" | "highest" | "lowest")}
                className="bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--text)] focus:outline-none cursor-pointer"
              >
                <option value="recent">{t("pdpComm.reviews.sortRecent", "Most Recent")}</option>
                <option value="highest">{t("pdpComm.reviews.sortHighest", "Highest Rated")}</option>
                <option value="lowest">{t("pdpComm.reviews.sortLowest", "Lowest Rated")}</option>
              </select>
            </div>
          </div>

          {/* Review submission form, visible when formOpen is true. */}
          {formOpen && (
            <form onSubmit={handleReviewSubmit} className="bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl p-5 md:p-6 flex flex-col gap-4 animate-fadein shadow-sm">
              <div className="flex justify-between items-center border-b border-[var(--border)]/40 pb-3">
                <h3 className="font-serif text-sm font-semibold uppercase tracking-wider text-[var(--text)]">
                  {t("pdpComm.reviews.formTitle", "Share Your Experience")}
                </h3>
                {session?.user && (
                  <span className="text-[8px] uppercase tracking-wider text-green-600 bg-green-500/10 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                    <UserCheck size={10} /> {t("pdpComm.reviews.signedIn", "Account Signed In")}
                  </span>
                )}
              </div>

              {/* Incentive banner encouraging media attachments. */}
              <div className="p-3 bg-[var(--gold)]/10 border border-[var(--gold)]/30 rounded-xl flex items-center gap-2 text-xs font-sans">
                <Sparkles size={14} className="text-[var(--gold)] shrink-0 animate-pulse" />
                <p className="text-[10px] text-[var(--text)] font-medium leading-relaxed">
                  <strong className="text-[var(--gold)] uppercase">{t("pdpComm.reviews.rewardStrong", "VIP Patron Reward:")}</strong> {t("pdpComm.reviews.rewardText", "Attach product photos or video links to earn instant store credits & verified badge!")}
                </p>
              </div>

              <div>
                <span className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-2">{t("pdpComm.reviews.selectRating", "Select Rating")}</span>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((stars) => (
                    <button key={stars} type="button" onClick={() => setNewRating(stars)} className="p-1 hover:scale-110 transition-transform cursor-pointer">
                      <Star size={22} className={stars <= newRating ? "text-[var(--gold)]" : "text-[var(--border)]"} fill={stars <= newRating ? "currentColor" : "none"} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">{t("pdpComm.reviews.nameLabel", "Your Full Name")}</label>
                  <input
                    type="text"
                    required
                    value={newAuthor}
                    onChange={(e) => setNewAuthor(e.target.value)}
                    placeholder={t("pdpComm.reviews.namePlaceholder", "e.g. Liam Sterling")}
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>
                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">{t("pdpComm.reviews.headlineLabel", "Review Headline")}</label>
                  <input type="text" required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder={t("pdpComm.reviews.headlinePlaceholder", "e.g. Immaculate Quality")} className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]" />
                </div>
              </div>

              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">{t("pdpComm.reviews.contentLabel", "Your Review / Correspondence")}</label>
                <textarea rows={4} required value={newContent} onChange={(e) => setNewContent(e.target.value)} placeholder={t("pdpComm.reviews.contentPlaceholder", "Detail your experience with this creation...")} className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] resize-none font-light" />
              </div>

              {/* Attachment section for images and video links. */}
              <div className="border-t border-[var(--border)]/40 pt-3 space-y-3">
                <span className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold">{t("pdpComm.reviews.attachLabel", "Attach Media (Photos & Video Links)")}</span>

                <div className="flex gap-3 flex-wrap items-center">
                  <label className="px-3.5 py-2 border border-[var(--gold)]/30 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--text)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all bg-[var(--bg)] flex items-center gap-1.5">
                    <Camera size={12} className="text-[var(--gold)]" />
                    {isUploadingImage ? t("pdpComm.reviews.uploadingPhotos", "Uploading Photos...") : t("pdpComm.reviews.uploadPhotos", "Upload Photos (Multiple)")}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={isUploadingImage}
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setShowVideoInput(!showVideoInput)}
                    className="px-3.5 py-2 border border-[var(--gold)]/30 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--text)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all bg-[var(--bg)] flex items-center gap-1.5"
                  >
                    <LinkIcon size={12} className="text-[var(--gold)]" />
                    {showVideoInput ? t("pdpComm.reviews.cancelVideo", "Cancel Video Link") : t("pdpComm.reviews.attachVideo", "Attach Video Link")}
                  </button>
                </div>

                {showVideoInput && (
                  <div className="p-3 bg-[var(--bg)] border border-[var(--gold)]/40 rounded-xl space-y-2 animate-fadein text-left">
                    <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold">
                      {t("pdpComm.reviews.videoLabel", "Paste Video Link (YouTube / Shorts / TikTok / Reels / MP4)")}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={videoUrlInput}
                        onChange={e => setVideoUrlInput(e.target.value)}
                        placeholder={t("pdpComm.reviews.videoPlaceholder", "https://youtube.com/shorts/... or TikTok URL")}
                        className="flex-1 bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-3 py-1.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                      />
                      <button
                        type="button"
                        onClick={handleAddVideoLink}
                        className="px-3 py-1.5 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] text-[8px] font-bold uppercase tracking-wider rounded-lg cursor-pointer transition-all shrink-0"
                      >
                        {t("pdpComm.reviews.addLink", "Add Link")}
                      </button>
                    </div>
                  </div>
                )}

                {(uploadedImages.length > 0 || uploadedVideos.length > 0) && (
                  <div className="flex gap-2 flex-wrap pt-2">
                    {uploadedImages.map((img, i) => (
                      <div key={i} className="relative w-12 h-12 rounded-lg overflow-hidden border border-[var(--gold)] group shrink-0">
                        <SmartImage src={img} alt={t("pdpComm.reviews.uploadedAlt", "Uploaded attachment")} sizes="48px" className="object-cover" />
                        <button type="button" onClick={() => setUploadedImages(uploadedImages.filter((_, idx) => idx !== i))} className="absolute top-0.5 right-0.5 bg-black/80 text-white rounded-full p-0.5 text-[8px] cursor-pointer">✕</button>
                      </div>
                    ))}
                    {uploadedVideos.map((vid, i) => (
                      <div key={i} className="relative h-8 px-2.5 bg-black text-[var(--gold)] border border-[var(--gold)] rounded-lg flex items-center gap-1.5 text-[8px] font-mono shrink-0">
                        <Video size={12} />
                        <span className="truncate max-w-[100px]">{vid}</span>
                        <button type="button" onClick={() => setUploadedVideos(uploadedVideos.filter((_, idx) => idx !== i))} className="text-red-400 hover:text-white ml-1 font-bold cursor-pointer">✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button type="submit" className="py-3 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer mt-2">
                {t("pdpComm.reviews.submitCta", "Submit Correspondence")}
              </button>
            </form>
          )}

          {/* Renders the list of reviews after applying filters and sorting. */}
          <div className="flex flex-col gap-5">
            {processedReviews.length > 0 ? (
              processedReviews.map((review) => (
                <div key={review.id} className="p-5 border border-[var(--border)] rounded-2xl bg-[var(--card-bg)] flex flex-col gap-3 transition-colors hover:border-[var(--gold)]/30 shadow-sm">
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex items-start gap-3">
                      <div className="relative w-9 h-9 rounded-full overflow-hidden border border-[var(--border)] bg-[var(--bg)] shrink-0 flex items-center justify-center font-serif text-[10px] text-[var(--gold)] font-bold select-none">
                        {review.avatar ? (
                          <Image src={review.avatar} alt={review.author} fill sizes="36px" className="object-cover" />
                        ) : (
                          review.author.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-serif text-xs font-semibold text-[var(--text)]">{review.author}</span>
                          {review.verified && (
                            <span className="inline-flex items-center gap-1 text-[8px] font-bold text-green-600 bg-green-500/10 px-2 py-0.5 rounded-full uppercase tracking-wider">
                              <Check size={9} strokeWidth={3} /> {t("pdpComm.reviews.verifiedBadge", "Verified Patron")}
                            </span>
                          )}
                        </div>
                        <span className="text-[9px] text-[var(--muted)] mt-0.5">{formatRelativeTime(review.date, language, t)}</span>
                      </div>
                    </div>
                    <div className="flex gap-0.5">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={11} className="text-[var(--gold)]" fill={i < review.rating ? "currentColor" : "none"} />
                      ))}
                    </div>
                  </div>

                  <div className="text-left mt-1">
                    <h4 className="font-serif text-xs font-semibold text-[var(--text)] uppercase tracking-wide">{review.title}</h4>
                    <p className="text-xs text-[var(--muted)] leading-relaxed font-light mt-1.5 font-sans">{review.content}</p>
                  </div>

                  {/* Render attached media if present. */}
                  {((review.images && review.images.length > 0) || (review.videos && review.videos.length > 0)) && (
                    <div className="flex flex-wrap gap-2.5 mt-1 select-none">
                      {review.images?.map((imgSrc, i) => (
                        <div key={i} onClick={() => setActiveMedia({ type: "image", url: imgSrc })} className="relative w-14 h-14 rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg)] cursor-zoom-in group shrink-0">
                          <Image src={imgSrc} alt={t("pdpComm.reviews.attachmentAlt", "Review attachment")} fill sizes="56px" className="object-cover group-hover:scale-110 transition-transform duration-300" />
                        </div>
                      ))}
                      {review.videos?.map((vidSrc, i) => (
                        <div key={i} onClick={() => setActiveMedia({ type: "video", url: vidSrc })} className="relative h-14 px-3 rounded-xl border border-[var(--gold)]/50 bg-black flex items-center gap-1.5 text-[9px] font-mono text-[var(--gold)] cursor-pointer shrink-0 hover:bg-[var(--gold)] hover:text-black transition-all">
                          <Video size={14} className="animate-pulse" />
                          <span>{t("pdpComm.reviews.watchVideo", "Watch Video")}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Display official Atelier response if available. */}
                  {review.response && (
                    <div className="mt-2 p-3.5 bg-[var(--bg)] border-l-2 border-[var(--gold)] rounded-r-xl text-left flex gap-2.5">
                      <MessageSquare size={14} className="text-[var(--gold)] shrink-0 mt-0.5" />
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold">{t("pdpComm.reviews.atelierResponse", "Atelier Response")}</span>
                        <p className="text-xs text-[var(--muted)] leading-relaxed italic font-light">&ldquo;{review.response}&rdquo;</p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-3 border-t border-[var(--border)]/40 pt-3 mt-1">
                    <span className="text-[9px] text-[var(--muted)] uppercase tracking-wider font-semibold">{t("pdpComm.reviews.helpfulQ", "Was this helpful?")}</span>
                    <button
                      onClick={() => handleHelpfulVote(review.id)}
                      className={`inline-flex items-center gap-1.5 text-[9px] uppercase tracking-wider font-bold transition-colors cursor-pointer ${votedReviews.has(review.id) ? "text-[var(--gold)]" : "text-[var(--text)]/60 hover:text-[var(--gold)]"}`}
                    >
                      <ThumbsUp size={10} /> {t("pdpComm.reviews.helpfulCta", "Helpful ({count})").replace("{count}", String(review.helpfulCount))}
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-10 border border-dashed border-[var(--border)] rounded-2xl bg-[var(--bg)]/10 text-xs text-[var(--muted)] select-none">
                {t("pdpComm.reviews.empty", "No client feedback found matching the selected criteria.")}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Lightbox portal for viewing images or playing videos in fullscreen. */}
      {isClient && activeMedia && createPortal(
        <div onClick={() => setActiveMedia(null)} className="fixed inset-0 bg-black/95 backdrop-blur-md z-[9999] flex items-center justify-center p-4 animate-fadein select-none">
          <button onClick={() => setActiveMedia(null)} className="absolute top-6 right-6 text-[var(--gold)] border border-[var(--gold)]/30 w-11 h-11 rounded-full flex items-center justify-center hover:bg-[var(--gold)] hover:text-black transition-colors cursor-pointer z-50" aria-label={t("pdpComm.reviews.closePreviewAria", "Close Preview")}>
            <X size={20} />
          </button>

          <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-4xl max-h-[85vh] flex items-center justify-center">
            {activeMedia.type === "image" ? (
              <div className="relative w-full h-[75vh]">
                <Image src={activeMedia.url} alt={t("pdpComm.reviews.videoAlt", "Review Media Full Preview")} fill sizes="100vw" className="object-contain rounded-xl shadow-2xl" />
              </div>
            ) : (
              renderUniversalVideoPlayer(activeMedia.url, t)
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
