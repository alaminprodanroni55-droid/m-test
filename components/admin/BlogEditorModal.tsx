// components/admin/BlogEditorModal.tsx
// This client component provides a modal interface for creating and editing
// blog posts with a rich layout block system. It supports title, category,
// excerpt, and a flexible block editor that includes title, paragraph,
// bullet list, quote, and image blocks. The image block includes a direct
// upload button that allows the admin to upload images from their device
// and automatically converts them to WebP format. The modal also manages
// the main cover image upload and form submission.

"use client";

import React, { useState } from "react";
import { Upload, X, Sparkles } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";

type BlogBlock = {
  type: "title" | "paragraph" | "bullet" | "quote" | "image";
  content: string;
  bullets?: string[];
};

type BlogEditorModalProps = {
  blogBlocks: BlogBlock[];
  blogCategory: string;
  blogContent: string;
  blogExcerpt: string;
  blogImage: string;
  blogStatus: "Draft" | "Published";
  blogTitle: string;
  handleBlogImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleCreateBlogPost: (e: React.FormEvent) => void;
  isUploadingBlogImg: boolean;
  setBlogBlocks: React.Dispatch<React.SetStateAction<BlogBlock[]>>;
  setBlogCategory: React.Dispatch<React.SetStateAction<string>>;
  setBlogContent: React.Dispatch<React.SetStateAction<string>>;
  setBlogExcerpt: React.Dispatch<React.SetStateAction<string>>;
  setBlogImage: React.Dispatch<React.SetStateAction<string>>;
  setBlogStatus: React.Dispatch<React.SetStateAction<"Draft" | "Published">>;
  setBlogTitle: React.Dispatch<React.SetStateAction<string>>;
  setIsBlogModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

export default function BlogEditorModal({
  blogBlocks = [],
  blogCategory,
  blogContent,
  blogExcerpt,
  blogImage,
  blogStatus,
  blogTitle,
  handleBlogImageUpload,
  handleCreateBlogPost,
  isUploadingBlogImg,
  setBlogBlocks,
  setBlogCategory,
  setBlogContent,
  setBlogExcerpt,
  setBlogImage,
  setBlogStatus,
  setBlogTitle,
  setIsBlogModalOpen,
}: BlogEditorModalProps) {
  const { showToast } = useFeedback();
  const [isUploadingBlockIdx, setIsUploadingBlockIdx] = useState<number | null>(null);

  // Handles uploading an image for a specific block, storing the result URL
  // in the block's content field. Converts to WebP automatically.
  const handleBlockImageUpload = async (bIdx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast("File size exceeds 5MB limit.", "error");
      return;
    }

    setIsUploadingBlockIdx(bIdx);
    showToast(`Uploading block #${bIdx + 1} editorial photo...`, "info");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "blog-blocks");

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const data = await res.json();
        const updated = [...blogBlocks];
        updated[bIdx].content = data.url;
        setBlogBlocks(updated);
        showToast(`Block #${bIdx + 1} photo uploaded and converted to WebP!`, "success");
      } else {
        showToast("Failed to upload block image.", "error");
      }
    } catch (_err) {
      showToast("Upload connection error.", "error");
    } finally {
      setIsUploadingBlockIdx(null);
      e.target.value = "";
    }
  };

  return (
    <>
      {/* Backdrop overlay */}
      <div
        onClick={() => setIsBlogModalOpen(false)}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[300] animate-fadein"
      />
      {/* Modal content container */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[95%] max-w-xl max-h-[88vh] overflow-y-auto no-scrollbar bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 pb-10 shadow-2xl z-[350] animate-fadein text-left font-sans select-none">
        
        {/* Modal Header */}
        <div className="flex justify-between items-center mb-5 pb-3 border-b border-[var(--border)]">
          <div>
            <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5">
              Journal Editorial Studio
            </span>
            <h3 className="font-serif text-lg font-semibold text-[var(--text)]">
              Write Maison Journal Article
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setIsBlogModalOpen(false)}
            className="text-[var(--muted)] hover:text-white w-7 h-7 rounded-full bg-[var(--bg)] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X size={15} />
          </button>
        </div>

        <form onSubmit={handleCreateBlogPost} className="space-y-4 text-xs font-sans">
          {/* Article Title */}
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
              Article Title
            </label>
            <input
              type="text"
              required
              value={blogTitle}
              onChange={(e) => setBlogTitle(e.target.value)}
              placeholder="e.g., The Alchemy of Pure Italian Cashmere"
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] font-semibold focus:outline-none focus:border-[var(--gold)]"
            />
          </div>

          {/* Category & Publication Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                Category / Tag
              </label>
              <input
                type="text"
                required
                value={blogCategory}
                onChange={(e) => setBlogCategory(e.target.value)}
                placeholder="e.g., Heritage, Styling, Leather Craft"
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
              />
            </div>
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                Publication Status
              </label>
              <div className="flex gap-1.5">
                {(["Draft", "Published"] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setBlogStatus(status)}
                    className={`flex-1 px-3 py-2.5 rounded-xl text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer border ${
                      blogStatus === status
                        ? status === "Published"
                          ? "bg-green-600/10 border-green-600/50 text-green-600"
                          : "bg-amber-500/10 border-amber-500/50 text-amber-600"
                        : "bg-[var(--bg)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    {status === "Draft" ? "Draft (Hidden)" : "Published (Live)"}
                  </button>
                ))}
              </div>
            </div>
          </div>
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                Main Cover Photo (URL or Upload)
              </label>
              <div className="flex gap-1.5 items-center">
                <input
                  type="url"
                  required
                  value={blogImage}
                  onChange={(e) => setBlogImage(e.target.value)}
                  placeholder="https://..."
                  className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] font-mono focus:outline-none min-w-0"
                />
                <label className="px-3 py-2 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all shrink-0 bg-[var(--card-bg)] flex items-center gap-1 shadow-sm active:scale-95">
                  <Upload size={9} />
                  {isUploadingBlogImg ? "..." : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={isUploadingBlogImg}
                    onChange={handleBlogImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

          {/* Cover Image Preview */}
          {blogImage && (
            <div className="relative aspect-[16/9] w-36 border border-[var(--border)] rounded-xl bg-black overflow-hidden shadow-inner select-none animate-fadein">
              <img loading="lazy" decoding="async"
                src={blogImage}
                alt="Cover preview"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-1 left-1 bg-black/70 text-white text-[7px] font-bold uppercase px-1.5 py-0.5 rounded">
                Cover Preview
              </span>
            </div>
          )}

          {/* Excerpt */}
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
              Short Excerpt (Snippet)
            </label>
            <input
              type="text"
              required
              value={blogExcerpt}
              onChange={(e) => setBlogExcerpt(e.target.value)}
              placeholder="A compelling brief summary to attract patrons to read..."
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
            />
          </div>

          {/* Editorial Layout Blocks with Direct Image Upload */}
          <div className="border-t border-[var(--border)]/40 pt-5 mt-3 text-left">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[9px] uppercase tracking-widest text-[var(--gold)] font-bold flex items-center gap-1">
                <Sparkles size={11} /> Editorial Layout Blocks ({blogBlocks.length})
              </span>
              <div className="flex gap-1 flex-wrap">
                {(["title", "paragraph", "bullet", "quote", "image"] as const).map(
                  (type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() =>
                        setBlogBlocks([
                          ...blogBlocks,
                          {
                            type,
                            content: "",
                            bullets: type === "bullet" ? [""] : undefined,
                          },
                        ])
                      }
                      className="text-[8px] uppercase tracking-wider text-[var(--gold)] border border-[var(--gold)]/30 hover:border-[var(--gold)] px-2 py-0.5 rounded-lg hover:bg-[var(--gold)]/10 cursor-pointer transition-all"
                    >
                      + {type}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 max-h-60 overflow-y-auto no-scrollbar pr-1">
              {blogBlocks.map((block: BlogBlock, bIdx: number) => (
                <div
                  key={bIdx}
                  className="bg-[var(--bg)]/50 border border-[var(--border)]/60 p-3 rounded-2xl flex flex-col gap-2 relative text-left"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setBlogBlocks(blogBlocks.filter((_, i) => i !== bIdx))
                    }
                    className="absolute top-2 right-2 text-red-500 hover:text-red-700 text-xs font-bold cursor-pointer p-0.5"
                    title="Delete Block"
                  >
                    ✕
                  </button>
                  <span className="text-[8px] font-bold text-[var(--gold)] uppercase font-mono">
                    Block #{bIdx + 1} ({block.type})
                  </span>

                  {/* Image Block: URL input + direct file upload button */}
                  {block.type === "image" ? (
                    <div className="space-y-2">
                      <div className="flex gap-1.5 items-center">
                        <input
                          type="url"
                          value={block.content}
                          onChange={(e) => {
                            const updated = [...blogBlocks];
                            updated[bIdx].content = e.target.value;
                            setBlogBlocks(updated);
                          }}
                          placeholder="Enter image URL or click Upload Photo..."
                          className="flex-1 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] font-mono focus:outline-none"
                        />
                        <label className="px-3 py-2 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all shrink-0 bg-[var(--card-bg)] flex items-center gap-1 shadow-sm active:scale-95">
                          <Upload size={9} />
                          {isUploadingBlockIdx === bIdx ? "..." : "Upload Photo"}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={isUploadingBlockIdx === bIdx}
                            onChange={(e) => handleBlockImageUpload(bIdx, e)}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {/* Block image preview */}
                      {block.content && (
                        <div className="relative aspect-[16/9] w-32 border border-[var(--border)] rounded-xl bg-black overflow-hidden shadow-inner">
                          <img loading="lazy" decoding="async"
                            src={block.content}
                            alt="Block image preview"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                    </div>
                  ) : block.type !== "bullet" ? (
                    <textarea
                      rows={block.type === "paragraph" ? 3 : block.type === "quote" ? 2 : 1}
                      value={block.content}
                      onChange={(e) => {
                        const updated = [...blogBlocks];
                        updated[bIdx].content = e.target.value;
                        setBlogBlocks(updated);
                      }}
                      placeholder={`Enter ${block.type} content...`}
                      className={`w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] resize-none ${
                        block.type === "quote" ? "italic font-serif" : ""
                      }`}
                    />
                  ) : (
                    // Bullet list block: each bullet is an input field
                    <div className="space-y-1.5">
                      {block.bullets?.map((bull: string, bullIdx: number) => (
                        <input
                          key={bullIdx}
                          type="text"
                          value={bull}
                          onChange={(e) => {
                            const updated = [...blogBlocks];
                            if (updated[bIdx].bullets) {
                              updated[bIdx].bullets![bullIdx] = e.target.value;
                              setBlogBlocks(updated);
                            }
                          }}
                          placeholder={`Point #${bullIdx + 1}...`}
                          className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--text)] focus:outline-none"
                        />
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...blogBlocks];
                          updated[bIdx].bullets?.push("");
                          setBlogBlocks(updated);
                        }}
                        className="text-[8px] uppercase tracking-wider text-[var(--gold)] border border-[var(--gold)]/20 px-2 py-0.5 rounded-lg hover:bg-[var(--gold)]/10"
                      >
                        + Add Point
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Article Full Body (Optional fallback if no layout blocks used) */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold">
                Article Body (Plain Text or Direct HTML Fallback)
              </label>
              <span className="text-[7.5px] font-mono text-[var(--muted)]">
                {blogBlocks.length > 0 ? "Optional (Blocks Active)" : "Required if no blocks"}
              </span>
            </div>
            <textarea
              rows={5}
              value={blogContent}
              onChange={(e) => setBlogContent(e.target.value)}
              placeholder="Write the article body as plain text here if you are not using layout blocks above..."
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl p-3.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] resize-none font-light"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full py-3.5 bg-[var(--gold)] text-black hover:bg-white font-bold uppercase tracking-widest text-[9.5px] rounded-xl transition-all cursor-pointer shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)]"
          >
            Publish Article to Journal ➔
          </button>
        </form>
      </div>
    </>
  );
}
