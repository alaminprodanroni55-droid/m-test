// components/admin/UgcTab.tsx
// This client component provides an administrative interface for managing
// User-Generated Content (UGC) from Instagram. It allows admins to add new
// "Instagram looks" with an image, username, likes count, optional Instagram
// URL, and a tagged product (searchable via a product selector with live search).
// The component also displays a list of existing UGC posts with delete functionality.

"use client";

import { useState } from "react";
import {Camera, Pencil, Search, Trash2, Upload, X} from "lucide-react";
import type { UgcTabProps, AdminUgcPost } from "@/types/admin";
import type { Product } from "@/types/ecommerce";

import AdminEmptyState from "@/components/admin/AdminEmptyState";

export default function UgcTab({
  handleCreateUgcPost,
  handleDeleteUgcPost,
  handleEditUgcPost,
  handleUgcImageUpload,
  isLoadingUgc,
  isUploadingUgcImg,
  editingUgcPost,
  resetUgcForm,
  newUgcImage,
  newUgcInstagramUrl,
  newUgcLikes,
  newUgcProductId,
  newUgcUsername,
  setNewUgcImage,
  setNewUgcInstagramUrl,
  setNewUgcLikes,
  setNewUgcProductId,
  setNewUgcUsername,
  ugcPosts = [],
  products = [],
}: UgcTabProps) {
  const [prodSearchQuery, setProdSearchQuery] = useState("");
  const [isProdDropdownOpen, setIsProdDropdownOpen] = useState(false);
  const [postSearchQuery, setPostSearchQuery] = useState("");

  const selectedProduct = products.find((p: Product) => p.id === Number(newUgcProductId));

  const filteredPosts = (ugcPosts || []).filter((post: AdminUgcPost) => {
    if (!postSearchQuery.trim()) return true;
    const q = postSearchQuery.toLowerCase().trim();
    const matchedProd = products.find((p: Product) => p.id === post.productId);
    return (
      post.username.toLowerCase().includes(q) ||
      String(post.likes).includes(q) ||
      (matchedProd && (
        matchedProd.title.toLowerCase().includes(q) ||
        (matchedProd.sku && matchedProd.sku.toLowerCase().includes(q))
      )) ||
      String(post.productId).includes(q)
    );
  });

  const filteredProducts = products.filter((p: Product) => {
    if (!prodSearchQuery.trim()) return true;
    const q = prodSearchQuery.toLowerCase().trim();
    return (
      p.title.toLowerCase().includes(q) ||
      (p.sku && p.sku.toLowerCase().includes(q)) ||
      String(p.id).includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadein text-left font-sans select-none">
      {/* Left column: form for adding a new UGC post */}
      <div className="lg:col-span-5 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 shadow-sm">
        <div className="flex justify-between items-center border-b border-[var(--border)] pb-3 mb-5">
          <div>
            <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5">
              Social Proof UGC Hub
            </span>
            <h3 className="font-serif text-lg text-[var(--text)] font-semibold">
              {editingUgcPost ? "Update Instagram Look" : "Publish Instagram Look"}
            </h3>
          </div>
          {editingUgcPost && (
            <button
              type="button"
              onClick={resetUgcForm}
              className="flex items-center gap-1 px-3 py-1.5 border border-[var(--border)] hover:border-[var(--gold)] text-[8.5px] font-bold uppercase tracking-wider text-[var(--muted)] hover:text-[var(--gold)] rounded-xl transition-all cursor-pointer active:scale-95"
            >
              <X size={10} /> Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleCreateUgcPost} className="flex flex-col gap-4 text-xs font-sans">
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
              Photo URL / Direct File Upload
            </label>
            <div className="flex gap-1.5 items-center">
              <input
                type="url"
                required
                value={newUgcImage}
                onChange={(e) => setNewUgcImage(e.target.value)}
                placeholder="https://..."
                className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] font-mono focus:outline-none focus:border-[var(--gold)] min-w-0"
              />
              <label className="px-3.5 py-2.5 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8.5px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all shrink-0 bg-[var(--card-bg)] flex items-center gap-1 shadow-sm active:scale-95">
                <Upload size={10} />
                {isUploadingUgcImg ? "..." : "Upload"}
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploadingUgcImg}
                  onChange={handleUgcImageUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Image preview */}
          {newUgcImage && (
            <div className="relative aspect-square w-24 rounded-2xl overflow-hidden border border-[var(--border)] bg-black shadow-inner">
              <img loading="lazy" decoding="async" src={newUgcImage} alt="Look Preview" className="w-full h-full object-cover" />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                Instagram Handle (@username)
              </label>
              <input
                type="text"
                required
                value={newUgcUsername}
                onChange={(e) => setNewUgcUsername(e.target.value)}
                placeholder="e.g., @stylebyemma"
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
              />
            </div>

            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                Likes Count
              </label>
              <input
                type="number"
                required
                value={newUgcLikes}
                onChange={(e) => setNewUgcLikes(e.target.value ? Number(e.target.value) : "")}
                placeholder="e.g., 284"
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-[var(--gold)] focus:outline-none focus:border-[var(--gold)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
              Direct Instagram Post URL (Optional)
            </label>
            <input
              type="url"
              value={newUgcInstagramUrl}
              onChange={(e) => setNewUgcInstagramUrl(e.target.value)}
              placeholder="https://instagram.com/p/..."
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] font-mono focus:outline-none focus:border-[var(--gold)]"
            />
          </div>

          {/* Searchable product tagger for the UGC post */}
          <div className="relative space-y-2 border-t border-[var(--border)]/40 pt-4">
            <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold">
              Tag Catalog Product (Searchable 1000+ Items)
            </label>

            {selectedProduct ? (
              <div className="p-3 bg-[var(--bg)]/60 border border-[var(--border)] rounded-2xl flex items-center justify-between gap-3 shadow-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative w-10 h-12 rounded-xl overflow-hidden border border-[var(--border)] bg-black shrink-0">
                    <img loading="lazy" decoding="async" src={selectedProduct.image} alt={selectedProduct.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0 text-left">
                    <span className="text-[7.5px] uppercase tracking-wider text-[var(--gold)] font-bold block truncate">
                      {selectedProduct.category}
                    </span>
                    <h5 className="font-serif text-xs font-bold text-[var(--text)] truncate">
                      {selectedProduct.title}
                    </h5>
                    <span className="text-[9.5px] font-mono font-bold text-[var(--text)] block mt-0.5">
                      ${selectedProduct.price} · #{selectedProduct.sku || selectedProduct.id}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsProdDropdownOpen(!isProdDropdownOpen)}
                  className="px-3 py-1.5 bg-[var(--card-bg)] border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8.5px] font-bold uppercase tracking-wider text-[var(--gold)] rounded-xl transition-all shrink-0 cursor-pointer shadow-sm"
                >
                  {isProdDropdownOpen ? "Close List" : "Change Product"}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsProdDropdownOpen(true)}
                className="w-full py-3 bg-[var(--bg)]/60 border border-dashed border-[var(--gold)]/50 hover:border-[var(--gold)] rounded-2xl text-[9.5px] uppercase font-bold text-[var(--gold)] flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Search size={12} /> Click to Search &amp; Tag Catalog Product
              </button>
            )}

            {isProdDropdownOpen && (
              <div className="p-3 bg-[var(--card-bg)] border border-[var(--gold)]/40 rounded-2xl space-y-2.5 shadow-2xl animate-fadein">
                <div className="relative">
                  <input
                    type="text"
                    value={prodSearchQuery}
                    onChange={(e) => setProdSearchQuery(e.target.value)}
                    placeholder="Search by Title, SKU, ID, or Category..."
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 pl-8 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-medium"
                    autoFocus
                  />
                  <Search size={12} className="absolute left-2.5 top-2.5 text-[var(--muted)]" />
                </div>

                <div className="max-h-48 overflow-y-auto no-scrollbar divide-y divide-[var(--border)]/40 border border-[var(--border)]/40 rounded-xl">
                  {filteredProducts.length > 0 ? (
                    filteredProducts.map((p: Product) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setNewUgcProductId(p.id);
                          setIsProdDropdownOpen(false);
                          setProdSearchQuery("");
                        }}
                        className={`w-full p-2.5 text-left hover:bg-[var(--gold)]/10 flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                          p.id === Number(newUgcProductId) ? "bg-[var(--gold)]/15 font-bold" : ""
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-10 rounded-lg overflow-hidden border border-[var(--border)] shrink-0 bg-black">
                            <img loading="lazy" decoding="async" src={p.image} alt={p.title} className="w-full h-full object-cover" />
                          </div>
                          <div className="min-w-0">
                            <span className="text-xs text-[var(--text)] font-semibold block truncate">{p.title}</span>
                            <span className="text-[8px] font-mono text-[var(--muted)]">{p.category} · #{p.sku || p.id}</span>
                          </div>
                        </div>
                        <span className="font-serif text-xs font-bold text-[var(--gold)] shrink-0">${p.price}</span>
                      </button>
                    ))
                  ) : (
                    <div className="p-4 text-center text-xs text-[var(--muted)]">No matching products found.</div>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-3.5 bg-[var(--gold)] text-black hover:bg-white font-bold uppercase tracking-widest text-[9.5px] rounded-2xl transition-all cursor-pointer mt-2 shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)]"
          >
            {editingUgcPost ? "Update Instagram Look ➔" : "+ Publish to Instagram Gallery ➔"}
          </button>
        </form>
      </div>

      {/* Right column: list of existing UGC posts */}
      <div className="lg:col-span-7 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm p-6">
        <div className="border-b border-[var(--border)]/40 pb-3 mb-5 flex justify-between items-center">
          <div>
            <h3 className="font-serif text-lg text-[var(--text)] font-normal">Active Instagram Looks</h3>
            <p className="text-xs text-[var(--muted)] font-light mt-0.5">
              Curated customer and influencer looks displayed on your homepage.
            </p>
          </div>
          <span className="text-[9px] font-mono font-bold text-[var(--gold)] bg-[var(--gold)]/10 px-2.5 py-1 rounded-full border border-[var(--gold)]/20 uppercase">
            {ugcPosts?.length || 0} Looks
          </span>
        </div>

        {(ugcPosts?.length || 0) > 0 && (
          <div className="relative mb-4">
            <input
              type="text"
              value={postSearchQuery}
              onChange={(e) => setPostSearchQuery(e.target.value)}
              placeholder="Search by handle, likes, tagged product..."
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 pl-8 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
            />
            <Search size={12} className="absolute left-2.5 top-2.5 text-[var(--muted)]" />
          </div>
        )}

        {isLoadingUgc ? (
          <div className="py-20 text-center text-xs text-[var(--gold)] font-bold uppercase tracking-widest animate-pulse">
            Atelier is retrieving Instagram gallery...
          </div>
        ) : ugcPosts && ugcPosts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredPosts.map((post: AdminUgcPost) => {
              const matchedProd = products.find((p: Product) => p.id === post.productId);

              return (
                <div
                  key={post.id}
                  className="p-3.5 border border-[var(--border)] hover:border-[var(--gold)]/40 rounded-2xl bg-[var(--bg)]/30 flex items-center justify-between gap-3 transition-all shadow-sm"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Thumbnail preview of the UGC image */}
                    <div className="relative aspect-square w-16 rounded-xl overflow-hidden border border-[var(--border)] bg-black shrink-0">
                      <img loading="lazy" decoding="async" src={post.image} alt={post.username} className="w-full h-full object-cover" />
                    </div>

                    <div className="space-y-0.5 min-w-0 text-left">
                      <span className="text-[9.5px] font-bold text-[var(--gold)] block">
                        {post.username}
                      </span>
                      <span className="text-[8px] text-[var(--muted)] block font-mono">
                        ❤️ {post.likes} Likes
                      </span>
                      <span className="text-[8.5px] text-[var(--text)] font-semibold block truncate max-w-[130px]">
                        Tagged: {matchedProd ? matchedProd.title : `#ID ${post.productId}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEditUgcPost(post)}
                      className={`p-2 border text-[8px] uppercase font-bold tracking-wider rounded-xl transition-all cursor-pointer active:scale-95 ${
                        editingUgcPost?.id === post.id
                          ? "border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold)]"
                          : "border-[var(--gold)]/30 text-[var(--gold)] hover:bg-[var(--gold)]/10"
                      }`}
                      title="Edit Look"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteUgcPost(post.id)}
                      className="p-2 border border-red-500/20 text-red-500 hover:bg-red-500/10 text-[8px] uppercase font-bold tracking-wider rounded-xl transition-all cursor-pointer active:scale-95"
                      title="Delete Look"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (ugcPosts?.length || 0) > 0 ? (
          <div className="py-20 text-center text-xs text-[var(--muted)]">
            No Instagram posts match your search.
          </div>
        ) : (
<AdminEmptyState
            icon={Camera}
            title="No Instagram posts yet"
            description="Add Instagram UGC posts with the form above to feature real customer moments on the storefront."
          />
        )}
      </div>
    </div>
  );
}
