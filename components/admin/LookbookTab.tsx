// components/admin/LookbookTab.tsx
// This client component provides an administrative interface for managing the
// Lookbook collection. It includes a form to create new lookbook editorials
// with cover image upload (direct file or URL), title, description, category,
// and a searchable product tagger that supports 1000+ products. The product
// tagger allows admins to search and select products by title, SKU, ID, or
// category, and displays selected products as removable chips. The component
// also lists all existing lookbook entries with delete functionality.

"use client";

import React, { useState, useMemo } from "react";
import type { Product } from "@/types/ecommerce";
import { Search, Upload, Trash2, Sparkles, Tag, Pencil, X, Globe } from "lucide-react";

import AdminEmptyState from "@/components/admin/AdminEmptyState";
import LookbookTranslationsModal from "@/components/admin/LookbookTranslationsModal";
import type { TranslatableLookbookItem } from "@/components/admin/LookbookTranslationsModal";

interface LookbookItem {
  id: string;
  title: string;
  description: string;
  image: string;
  category: string;
  designerNote?: string;
  productIds: number[];
  translations?: unknown;
}

interface LookbookTabProps {
  handleCreateLookbook: (e: React.FormEvent) => void;
  handleDeleteLookbook: (id: string) => void;
  handleEditLookbook: (look: LookbookItem) => void;
  handleLookbookImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isLoadingLookbook: boolean;
  isUploadingLookImg: boolean;
  lookbookList: LookbookItem[];
  newLookCategory: string;
  newLookDescription: string;
  newLookDesignerNote: string;
  newLookImage: string;
  newLookTitle: string;
  selectedLookProductIds: number[];
  setNewLookCategory: (value: string) => void;
  setNewLookDescription: (value: string) => void;
  setNewLookDesignerNote: (value: string) => void;
  setNewLookImage: (value: string) => void;
  setNewLookTitle: (value: string) => void;
  toggleProductSelection: (id: number) => void;
  products: Product[];
  editingLook: LookbookItem | null;
  resetLookForm: () => void;
  refetchLookbooks?: () => void;
}

export default function LookbookTab({
  handleCreateLookbook,
  handleDeleteLookbook,
  handleEditLookbook,
  handleLookbookImageUpload,
  isLoadingLookbook,
  isUploadingLookImg,
  lookbookList = [],
  newLookCategory,
  newLookDescription,
  newLookDesignerNote,
  newLookImage,
  newLookTitle,
  selectedLookProductIds = [],
  setNewLookCategory,
  setNewLookDescription,
  setNewLookDesignerNote,
  setNewLookImage,
  setNewLookTitle,
  toggleProductSelection,
  products = [],
  editingLook,
  resetLookForm,
  refetchLookbooks,
}: LookbookTabProps) {
  // State for product search and filtering within the tagger.
  const [prodSearchQuery, setProdSearchQuery] = useState("");
  const [showOnlySelected, setShowOnlySelected] = useState(false);
  // State for searching the published looks list.
  const [lookSearchQuery, setLookSearchQuery] = useState("");
  const [translationsLook, setTranslationsLook] = useState<TranslatableLookbookItem | null>(null);

  const filteredLooks = useMemo(() => {
    const query = lookSearchQuery.toLowerCase().trim();
    if (!query) return lookbookList;
    return lookbookList.filter(
      (look) =>
        look.title.toLowerCase().includes(query) ||
        look.category.toLowerCase().includes(query) ||
        look.description.toLowerCase().includes(query)
    );
  }, [lookbookList, lookSearchQuery]);

  // Filter products based on search query and selected-only toggle.
  // Search matches against title, SKU, ID, and category.
  const filteredProducts = useMemo(() => {
    let list = products || [];

    if (showOnlySelected) {
      list = list.filter((p) => selectedLookProductIds.includes(p.id));
    }

    if (prodSearchQuery.trim()) {
      const q = prodSearchQuery.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          (p.sku && p.sku.toLowerCase().includes(q)) ||
          p.category.toLowerCase().includes(q) ||
          String(p.id).includes(q)
      );
    }

    return list;
  }, [products, prodSearchQuery, showOnlySelected, selectedLookProductIds]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadein text-left font-sans select-none">
      
      {/* Left column: form for creating a new lookbook with product tagger */}
      <div className="lg:col-span-6 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 shadow-sm">
        <div className="border-b border-[var(--border)]/40 pb-3 mb-5">
          <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5 flex items-center gap-1">
            <Sparkles size={11} className="text-[var(--gold)] animate-pulse" />
            Editorial Lookbook Architect
          </span>
          <h3 className="font-serif text-lg text-[var(--text)] font-semibold">
            {editingLook ? "Update Lookbook Editorial" : "Create Lookbook Editorial"}
          </h3>
          <p className="text-xs text-[var(--muted)] font-light mt-0.5">
            Create handcrafted outfit sets and tag multiple catalog products for a complete lookbook editorial.
          </p>
          {editingLook && (
            <button
              type="button"
              onClick={resetLookForm}
              className="mt-2 inline-flex items-center gap-1 text-[8.5px] uppercase font-bold tracking-wider text-[var(--muted)] hover:text-[var(--gold)] border border-[var(--border)] hover:border-[var(--gold)] px-2.5 py-1 rounded-lg transition-all cursor-pointer"
            >
              <X size={10} /> Cancel Editing &ldquo;{editingLook.title}&rdquo;
            </button>
          )}
        </div>

        <form onSubmit={handleCreateLookbook} className="flex flex-col gap-4 text-xs font-sans">
          
          {/* Cover Photo URL / Direct Upload */}
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
              Cover Photo / Direct File Upload *
            </label>
            <div className="flex gap-1.5 items-center">
              <input
                type="url"
                required
                value={newLookImage}
                onChange={(e) => setNewLookImage(e.target.value)}
                placeholder="https://.../editorial-cover.jpg"
                className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] font-mono focus:outline-none focus:border-[var(--gold)] min-w-0"
              />
              <label className="px-3.5 py-2.5 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8.5px] font-bold uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all shrink-0 bg-[var(--card-bg)] flex items-center gap-1 shadow-sm active:scale-95">
                <Upload size={10} />
                {isUploadingLookImg ? "..." : "Upload Cover"}
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploadingLookImg}
                  onChange={handleLookbookImageUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Cover Preview Thumbnail */}
          {newLookImage && (
            <div className="relative aspect-[16/9] w-36 rounded-2xl overflow-hidden border border-[var(--border)] bg-black shadow-inner">
              <img loading="lazy" decoding="async" src={newLookImage} alt="Cover Preview" className="w-full h-full object-cover" />
              <span className="absolute bottom-1 left-1 bg-black/75 backdrop-blur-md text-[7px] text-[var(--gold)] uppercase font-bold px-1.5 py-0.5 rounded">
                Cover Preview
              </span>
            </div>
          )}

          {/* Look Title and Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                Look Title *
              </label>
              <input
                type="text"
                required
                value={newLookTitle}
                onChange={(e) => setNewLookTitle(e.target.value)}
                placeholder="e.g., Florence Atelier Series"
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 text-xs text-[var(--text)] font-semibold focus:outline-none focus:border-[var(--gold)]"
              />
            </div>

            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                Category Filter *
              </label>
              <input
                type="text"
                required
                value={newLookCategory}
                onChange={(e) => setNewLookCategory(e.target.value)}
                placeholder="e.g., Editorial, Minimalist, Travel"
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
              />
            </div>
          </div>

          {/* Look Description */}
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Look Description *
            </label>
            <textarea
              rows={2}
              required
              value={newLookDescription}
              onChange={(e) => setNewLookDescription(e.target.value)}
              placeholder="Briefly describe the outfit styling and materials..."
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl p-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] resize-none font-light leading-relaxed"
            />
          </div>

          {/* Designer Note (Optional) */}
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Designer Note / Quote (Optional)
            </label>
            <input
              type="text"
              value={newLookDesignerNote}
              onChange={(e) => setNewLookDesignerNote(e.target.value)}
              placeholder="e.g., Inspired by Tuscan countryside tailoring..."
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 text-xs text-[var(--text)] focus:outline-none italic"
            />
          </div>

          {/* Searchable Product Tagger for 1000+ Products */}
          <div className="border-t border-[var(--border)]/40 pt-4 mt-2 space-y-3">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <div>
                <label className="block text-[8.5px] uppercase tracking-wider text-[var(--gold)] font-bold flex items-center gap-1">
                  <Tag size={11} /> Tag Catalog Products ({selectedLookProductIds.length} Selected) *
                </label>
                <p className="text-[7.5px] text-[var(--muted)] font-light">
                  Search and select the products that customers can purchase from this look.
                </p>
              </div>

              {/* Toggle filter: show only selected products */}
              <button
                type="button"
                onClick={() => setShowOnlySelected(!showOnlySelected)}
                className={`px-2.5 py-1 rounded-lg text-[8px] font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                  showOnlySelected
                    ? "bg-[var(--gold)] text-black border-[var(--gold)] shadow-sm"
                    : "bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--text)] border-[var(--border)]"
                }`}
              >
                {showOnlySelected ? "Show All Items" : `Selected Only (${selectedLookProductIds.length})`}
              </button>
            </div>

            {/* Live Search Bar */}
            <div className="relative">
              <input
                type="text"
                value={prodSearchQuery}
                onChange={(e) => setProdSearchQuery(e.target.value)}
                placeholder="Search 1000+ products by Title, SKU, ID, or Category..."
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 pl-9 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-medium"
              />
              <Search size={13} className="absolute left-3 top-3 text-[var(--muted)]" />
              {prodSearchQuery && (
                <button
                  type="button"
                  onClick={() => setProdSearchQuery("")}
                  className="absolute right-3 top-2.5 text-[var(--muted)] hover:text-[var(--text)] text-xs font-bold"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Selected Products Chips / Badge Bar */}
            {selectedLookProductIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto no-scrollbar p-2 bg-[var(--bg)]/40 rounded-xl border border-[var(--border)]/30">
                {selectedLookProductIds.map((id) => {
                  const p = products.find((prod) => prod.id === id);
                  if (!p) return null;
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--gold)]/10 border border-[var(--gold)]/30 text-[8px] font-bold text-[var(--gold)] uppercase"
                    >
                      <span className="truncate max-w-[110px]">{p.title}</span>
                      <span className="font-mono">(${p.price})</span>
                      <button
                        type="button"
                        onClick={() => toggleProductSelection(id)}
                        className="text-red-500 hover:text-red-700 font-bold ml-0.5 cursor-pointer"
                        title="Remove Tag"
                      >
                        ✕
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {/* Filtered Product List with Thumbnails and Checkboxes */}
            <div className="max-h-52 overflow-y-auto no-scrollbar border border-[var(--border)] rounded-2xl divide-y divide-[var(--border)]/40 bg-[var(--bg)]/20">
              {filteredProducts.length > 0 ? (
                filteredProducts.map((p: Product) => {
                  const isChecked = selectedLookProductIds.includes(p.id);
                  return (
                    <div
                      key={p.id}
                      onClick={() => toggleProductSelection(p.id)}
                      className={`p-2.5 flex items-center justify-between gap-3 hover:bg-[var(--gold)]/10 cursor-pointer transition-colors ${
                        isChecked ? "bg-[var(--gold)]/15 font-bold" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {/* Custom checkbox */}
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}} // parent onClick handles toggle
                          className="accent-[var(--gold)] w-3.5 h-3.5 shrink-0 cursor-pointer pointer-events-none"
                        />

                        {/* Thumbnail image */}
                        <div className="relative w-8 h-10 rounded-lg overflow-hidden border border-[var(--border)] bg-black shrink-0">
                          <img loading="lazy" decoding="async" src={p.image} alt={p.title} className="w-full h-full object-cover" />
                        </div>

                        {/* Title and category */}
                        <div className="min-w-0 text-left space-y-0.5">
                          <span className="text-xs text-[var(--text)] block truncate max-w-[180px] sm:max-w-[240px]">
                            {p.title}
                          </span>
                          <span className="text-[7.5px] font-mono text-[var(--muted)] block uppercase">
                            {p.category} · #{p.sku || p.id}
                          </span>
                        </div>
                      </div>

                      {/* Price */}
                      <span className="font-serif text-xs font-bold text-[var(--gold)] shrink-0 font-mono">
                        ${p.price}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="p-6 text-center text-xs text-[var(--muted)] font-light">
                  No catalog products found matching &ldquo;{prodSearchQuery}&rdquo;.
                </div>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full py-3.5 bg-[var(--gold)] text-black hover:bg-white font-bold uppercase tracking-widest text-[9.5px] rounded-2xl transition-all cursor-pointer mt-2 shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)]"
          >
            {editingLook ? "✓ Update Lookbook Editorial" : "+ Publish Lookbook Editorial ➔"}
          </button>
        </form>
      </div>

      {/* Right column: list of active lookbook entries */}
      <div className="lg:col-span-6 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm p-6">
        <div className="border-b border-[var(--border)]/40 pb-3 mb-5 flex justify-between items-center">
          <div>
            <h3 className="font-serif text-lg text-[var(--text)] font-normal">Active Lookbook Collections</h3>
            <p className="text-xs text-[var(--muted)] font-light mt-0.5">
              Curated styling editorials displayed on the homepage Lookbook section.
            </p>
          </div>
          <span className="text-[9px] font-mono font-bold text-[var(--gold)] bg-[var(--gold)]/10 px-2.5 py-1 rounded-full border border-[var(--gold)]/20 uppercase">
            {filteredLooks.length} Looks
          </span>
        </div>

        {/* Published looks search */}
        <div className="relative mb-4">
          <input
            type="text"
            value={lookSearchQuery}
            onChange={(e) => setLookSearchQuery(e.target.value)}
            placeholder="Search published looks by title, category or description..."
            className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 pl-9 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
          />
          <Search size={13} className="absolute left-3 top-2.5 text-[var(--muted)]" />
        </div>

        {isLoadingLookbook ? (
          <div className="py-20 text-center text-xs text-[var(--gold)] font-bold uppercase tracking-widest animate-pulse font-mono">
            Retrieving Lookbook gallery...
          </div>
        ) : filteredLooks.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredLooks.map((look: LookbookItem) => (
              <div
                key={look.id}
                className="p-3.5 border border-[var(--border)] hover:border-[var(--gold)]/40 rounded-2xl bg-[var(--bg)]/30 flex items-center justify-between gap-3 transition-all shadow-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative aspect-[3/4] w-14 rounded-xl overflow-hidden border border-[var(--border)] bg-black shrink-0">
                    <img loading="lazy" decoding="async" src={look.image} alt={look.title} className="w-full h-full object-cover" />
                  </div>

                  <div className="space-y-0.5 min-w-0 text-left">
                    <span className="text-[8px] uppercase tracking-wider font-bold text-[var(--gold)] block">
                      {look.category}
                    </span>
                    <h4 className="font-serif text-xs font-semibold text-[var(--text)] truncate max-w-[110px] sm:max-w-[130px]">
                      {look.title}
                    </h4>
                    <span className="text-[8px] font-mono text-[var(--muted)] block">
                      Tagged: {Array.isArray(look.productIds) ? look.productIds.length : 0} Products
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setTranslationsLook(look)}
                    className="p-2 border border-[var(--border)] text-[var(--muted)] hover:border-[var(--gold)] hover:text-[var(--gold)] text-[8px] uppercase font-bold rounded-xl transition-colors cursor-pointer active:scale-95"
                    title="Manage per-language translations"
                  >
                    <Globe size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEditLookbook(look)}
                    className="p-2 border border-[var(--gold)]/30 text-[var(--gold)] hover:bg-[var(--gold)]/10 text-[8px] uppercase font-bold rounded-xl transition-colors cursor-pointer active:scale-95"
                    title="Edit Editorial"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteLookbook(look.id)}
                    className="p-2 border border-red-500/20 text-red-500 hover:bg-red-500/10 text-[8px] uppercase font-bold rounded-xl transition-colors cursor-pointer shrink-0 active:scale-95"
                    title="Delete Editorial"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
<AdminEmptyState
            icon={Sparkles}
            title="No lookbooks yet"
            description="Curate product collections into shoppable lookbook spreads using the form above."
          />
        )}

      {/* Per-look translations modal */}
      <LookbookTranslationsModal
        open={translationsLook !== null}
        onClose={() => setTranslationsLook(null)}
        look={translationsLook}
        onSaved={refetchLookbooks}
      />
      </div>

    </div>
  );
}
