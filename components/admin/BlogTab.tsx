// components/admin/BlogTab.tsx
// This client component provides a management interface for blog posts in the
// admin dashboard. It displays all journal articles in a grid layout with
// search and category filtering capabilities. Each article shows its cover
// image, title, excerpt, and category, with action buttons to edit or delete
// the post. The component also includes a button to create new articles,
// which opens the BlogEditorModal.

"use client";

import React, { useState, useMemo } from "react";
import { Plus, Search, BookOpen, ExternalLink, Trash2, Edit3, Globe } from "lucide-react";
import Link from "next/link";

import AdminEmptyState from "@/components/admin/AdminEmptyState";
import BlogTranslationsModal from "@/components/admin/BlogTranslationsModal";
import type { TranslatableBlogPost } from "@/components/admin/BlogTranslationsModal";

type BlogPost = {
  id: string;
  image: string;
  category: string;
  title: string;
  excerpt: string;
  status?: string;
  date?: string;
  content?: string;
  translations?: unknown;
};

type BlogTabProps = {
  blogPosts: BlogPost[];
  handleDeleteBlogPost: (id: string) => void;
  handleEditBlogPost: (post: BlogPost) => void;
  isLoadingBlog: boolean;
  resetBlogForm: () => void;
  setIsBlogModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  refetchBlogPosts?: () => void;
};

export default function BlogTab({
  blogPosts = [],
  handleDeleteBlogPost,
  handleEditBlogPost,
  isLoadingBlog,
  resetBlogForm,
  setIsBlogModalOpen,
  refetchBlogPosts,
}: BlogTabProps) {
  // State for search and category filtering.
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [translationsPost, setTranslationsPost] = useState<TranslatableBlogPost | null>(null);

  // Derive the list of unique categories from all blog posts.
  const categories = useMemo(() => {
    const set = new Set<string>();
    blogPosts.forEach((b) => {
      if (b.category) set.add(b.category.trim());
    });
    return ["All", ...Array.from(set)];
  }, [blogPosts]);

  // Filter posts based on the selected category and search query.
  const filteredPosts = useMemo(() => {
    return blogPosts.filter((post) => {
      const matchesCategory =
        selectedCategory === "All" ||
        post.category.toLowerCase().trim() === selectedCategory.toLowerCase().trim();

      const matchesSearch =
        !searchQuery.trim() ||
        post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.id.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [blogPosts, selectedCategory, searchQuery]);

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm animate-fadein text-left font-sans select-none">
      
      {/* Header with title and create button */}
      <div className="p-6 border-b border-[var(--border)]/40 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5">
            Editorial &amp; Content Management
          </span>
          <h3 className="font-serif text-lg text-[var(--text)] font-semibold flex items-center gap-2">
            <BookOpen size={18} className="text-[var(--gold)]" />
            Maison Journal &amp; Editorial Articles
          </h3>
          <p className="text-xs text-[var(--muted)] font-light mt-0.5">
            Write, publish, and curate exclusive editorial articles with rich layout blocks.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetBlogForm();
            setIsBlogModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-black bg-[var(--gold)] hover:bg-white font-bold px-4 py-2.5 rounded-xl transition-all shadow-md active:scale-95 cursor-pointer shrink-0"
        >
          <Plus size={14} /> Write Article
        </button>
      </div>

      {/* Search and category filter bar */}
      <div className="p-4 bg-[var(--bg)]/30 border-b border-[var(--border)]/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="relative w-full sm:max-w-md">
          <input
            type="text"
            placeholder="Search articles by title, category, excerpt or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 pl-9 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
          />
          <Search size={13} className="absolute left-3 top-3 text-[var(--muted)]" />
        </div>

        {/* Category filter pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar w-full sm:w-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-[8.5px] font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                selectedCategory === cat
                  ? "bg-[var(--gold)] text-black font-black shadow-sm"
                  : "bg-[var(--card-bg)] text-[var(--text)]/70 hover:text-[var(--gold)] border border-[var(--border)]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Articles grid */}
      {isLoadingBlog ? (
        <div className="py-20 text-center text-xs text-[var(--gold)] font-bold uppercase tracking-widest animate-pulse">
          Atelier is retrieving journal articles...
        </div>
      ) : filteredPosts.length > 0 ? (
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPosts.map((post: BlogPost) => (
            <article
              key={post.id}
              className="border border-[var(--border)] hover:border-[var(--gold)]/40 rounded-2xl overflow-hidden bg-[var(--bg)]/20 flex flex-col justify-between p-4 group transition-all duration-300 shadow-sm"
            >
              <div className="space-y-3.5 text-left">
                {/* Cover image */}
                <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-[var(--border)] bg-black select-none">
                  <img loading="lazy" decoding="async"
                    src={post.image}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <span className="absolute top-2 left-2 bg-black/75 backdrop-blur-md text-[var(--gold)] text-[7.5px] uppercase font-bold tracking-widest px-2 py-0.5 rounded border border-[var(--gold)]/30">
                    {post.category}
                  </span>
                  {post.status === "Draft" && (
                    <span className="absolute top-2 right-2 bg-amber-500/90 text-black text-[7.5px] uppercase font-bold tracking-widest px-2 py-0.5 rounded">
                      Draft
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center text-[8px] uppercase tracking-wider font-extrabold text-[var(--muted)] font-mono">
                    <span>ID: #{post.id}</span>
                    <span>
                      {post.date
                        ? new Date(post.date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : ""}
                    </span>
                  </div>
                  <h4 className="font-serif text-sm font-semibold text-[var(--text)] leading-snug line-clamp-2 h-[2.5em] group-hover:text-[var(--gold)] transition-colors">
                    {post.title}
                  </h4>
                  <p className="text-[10px] text-[var(--muted)] font-light leading-relaxed line-clamp-2 mt-1">
                    {post.excerpt}
                  </p>
                </div>
              </div>

              {/* Action buttons: live link, edit, and delete */}
              <div className="border-t border-[var(--border)]/40 pt-3.5 mt-4 flex justify-between items-center select-none">
                <Link
                  href={`/blog/${post.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[8.5px] uppercase tracking-wider font-bold text-[var(--muted)] hover:text-[var(--gold)] flex items-center gap-1 transition-colors"
                  title="View live published article"
                >
                  <ExternalLink size={10} /> Live Article ↗
                </Link>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTranslationsPost(post)}
                    className="px-2.5 py-1 border border-[var(--border)] hover:border-[var(--gold)] bg-[var(--card-bg)] text-[var(--muted)] hover:text-[var(--gold)] text-[8.5px] uppercase font-bold tracking-wider rounded-lg transition-all cursor-pointer active:scale-95 flex items-center gap-1"
                    title="Manage per-language translations"
                  >
                    <Globe size={10} /> Translate
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEditBlogPost(post)}
                    className="px-2.5 py-1 border border-[var(--gold)]/30 hover:border-[var(--gold)] bg-[var(--card-bg)] text-[var(--gold)] text-[8.5px] uppercase font-bold tracking-wider rounded-lg transition-all cursor-pointer shadow-sm active:scale-95 flex items-center gap-1"
                  >
                    <Edit3 size={10} /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteBlogPost(post.id)}
                    className="p-1.5 text-red-500 hover:bg-red-500/10 border border-red-500/20 rounded-lg transition-colors cursor-pointer active:scale-95"
                    title="Delete Article"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <AdminEmptyState
          icon={BookOpen}
          title={searchQuery ? "No journal posts match your search" : "The journal is empty"}
          description={
            searchQuery
              ? "No articles found for your keyword or category. Try a different search."
              : "Publish your first story — drafts and published articles will be managed here."
          }
          actionLabel={searchQuery ? "Clear Search" : undefined}
          onAction={searchQuery ? () => setSearchQuery("") : undefined}
        />
      )}

      {/* Per-article translations modal */}
      <BlogTranslationsModal
        open={translationsPost !== null}
        onClose={() => setTranslationsPost(null)}
        post={translationsPost}
        onSaved={refetchBlogPosts}
      />
    </div>
  );
}
