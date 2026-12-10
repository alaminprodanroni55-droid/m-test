"use client";
// app/blog/[id]/BlogShareButton.tsx
// This component renders a share button for blog posts. It is implemented as
// a client component because it relies on client-side feedback mechanisms.
// The rest of the blog post page remains a server component for better performance.

import { Share2 } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";
import { useTranslation } from "@/context/LanguageContext";

export default function BlogShareButton() {
  const { showToast } = useFeedback();
  const { t } = useTranslation();

  return (
    <button
      onClick={() => showToast(t("blog.share.copied", "Boutique link copied to your clipboard."), "success")}
      className="flex items-center gap-1.5 ml-auto hover:text-[var(--gold)] cursor-pointer transition-colors"
    >
      <Share2 size={12} /> {t("blog.share.button", "Share")}
    </button>
  );
}
