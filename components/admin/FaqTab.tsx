// components/admin/FaqTab.tsx
// This client component provides an administrative interface for managing
// frequently asked questions (FAQs). It includes a form to add or edit FAQ
// entries (question and answer), a list of existing FAQ items with reorder
// (move up/down), search, delete, and per-language translations. The component
// is fully controlled via props and integrates with the admin API.

"use client";

import React, { useState } from "react";
import { ArrowDown, ArrowUp, Globe, HelpCircle, Pencil, Search, X } from "lucide-react";

import AdminEmptyState from "@/components/admin/AdminEmptyState";
import FaqTranslationsModal, { TranslatableFaqItem } from "@/components/admin/FaqTranslationsModal";
import type { AdminFaq } from "@/types/admin";

interface FaqTabProps {
  faqList: AdminFaq[];
  handleCreateFaq: (e: React.FormEvent) => void;
  handleDeleteFaq: (id: string) => void;
  handleEditFaq: (item: AdminFaq) => void;
  handleMoveFaq: (id: string, direction: "up" | "down") => void;
  resetFaqForm: () => void;
  editingFaq: AdminFaq | null;
  isLoadingFaq: boolean;
  newFaqAnswer: string;
  newFaqQuestion: string;
  setNewFaqAnswer: (value: string) => void;
  setNewFaqQuestion: (value: string) => void;
  refetchFaqs: () => void;
}

export default function FaqTab({
  faqList,
  handleCreateFaq,
  handleDeleteFaq,
  handleEditFaq,
  handleMoveFaq,
  resetFaqForm,
  editingFaq,
  isLoadingFaq,
  newFaqAnswer,
  newFaqQuestion,
  setNewFaqAnswer,
  setNewFaqQuestion,
  refetchFaqs,
}: FaqTabProps) {
  const [faqSearchQuery, setFaqSearchQuery] = useState("");
  const [translationsItem, setTranslationsItem] = useState<TranslatableFaqItem | null>(null);

  const sortedFaqs = [...faqList].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const filteredFaqs = sortedFaqs.filter((item: AdminFaq) => {
    if (!faqSearchQuery.trim()) return true;
    const q = faqSearchQuery.toLowerCase().trim();
    return item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q);
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadein text-left font-sans">
      {/* Form panel for adding or editing an FAQ */}
      <div className="lg:col-span-5 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 shadow-sm">
        <div className="border-b border-[var(--border)] pb-3 mb-5 flex justify-between items-center gap-2">
          <h3 className="font-serif text-lg text-[var(--text)] font-normal">
            {editingFaq ? "Edit FAQ Question" : "Add New FAQ Question"}
          </h3>
          {editingFaq && (
            <button
              type="button"
              onClick={resetFaqForm}
              className="flex items-center gap-1 px-3 py-1.5 border border-[var(--border)] hover:border-[var(--gold)] text-[8.5px] font-bold uppercase tracking-wider text-[var(--muted)] hover:text-[var(--gold)] rounded-xl transition-all cursor-pointer active:scale-95"
            >
              <X size={10} /> Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleCreateFaq} className="flex flex-col gap-4 text-xs font-sans">
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Question Title
            </label>
            <input
              type="text"
              required
              value={newFaqQuestion}
              onChange={(e) => setNewFaqQuestion(e.target.value)}
              placeholder="e.g., What are your shipping options?"
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Detailed Answer
            </label>
            <textarea
              rows={4}
              required
              value={newFaqAnswer}
              onChange={(e) => setNewFaqAnswer(e.target.value)}
              placeholder="Provide full answer..."
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-[var(--gold)] text-black font-semibold uppercase tracking-widest rounded-lg mt-2 hover:bg-white transition-colors cursor-pointer"
          >
            {editingFaq ? "Update FAQ" : "+ Publish FAQ"}
          </button>
        </form>
      </div>

      {/* List of existing FAQs with reorder, edit, translations, and delete */}
      <div className="lg:col-span-7 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm p-6">
        <div className="border-b border-[var(--border)] pb-3 mb-5 flex justify-between items-center">
          <h3 className="font-serif text-lg text-[var(--text)] font-normal">Active FAQ Directory</h3>
          <span className="text-[9px] font-mono font-bold text-[var(--gold)] bg-[var(--gold)]/10 px-2.5 py-1 rounded-full border border-[var(--gold)]/20 uppercase">
            {faqList?.length || 0} FAQs
          </span>
        </div>

        {(faqList?.length || 0) > 0 && (
          <div className="relative mb-4">
            <input
              type="text"
              value={faqSearchQuery}
              onChange={(e) => setFaqSearchQuery(e.target.value)}
              placeholder="Search questions and answers..."
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 pl-8 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
            />
            <Search size={12} className="absolute left-2.5 top-2.5 text-[var(--muted)]" />
          </div>
        )}

        {isLoadingFaq ? (
          <div className="py-16 text-center text-xs text-[var(--gold)] font-bold uppercase tracking-widest animate-pulse">
            Retrieving FAQs...
          </div>
        ) : filteredFaqs.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            {filteredFaqs.map((item: AdminFaq) => (
              <div
                key={item.id}
                className={`p-4 border rounded-2xl bg-[var(--bg)]/30 flex items-start justify-between gap-4 transition-all ${
                  editingFaq?.id === item.id
                    ? "border-[var(--gold)]"
                    : "border-[var(--border)]"
                }`}
              >
                <div className="space-y-1 min-w-0 text-left">
                  <h4 className="font-serif text-xs font-semibold text-[var(--text)]">{item.question}</h4>
                  <p className="text-[10px] text-[var(--muted)] font-light leading-relaxed">{item.answer}</p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={() => handleMoveFaq(item.id, "up")}
                      className="p-1 border border-[var(--border)] text-[var(--muted)] hover:text-[var(--gold)] hover:border-[var(--gold)]/40 rounded-lg transition-all cursor-pointer active:scale-95"
                      title="Move up"
                    >
                      <ArrowUp size={11} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveFaq(item.id, "down")}
                      className="p-1 border border-[var(--border)] text-[var(--muted)] hover:text-[var(--gold)] hover:border-[var(--gold)]/40 rounded-lg transition-all cursor-pointer active:scale-95"
                      title="Move down"
                    >
                      <ArrowDown size={11} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleEditFaq(item)}
                    className={`p-2 border text-[8px] uppercase font-bold tracking-wider rounded-lg transition-all cursor-pointer active:scale-95 ${
                      editingFaq?.id === item.id
                        ? "border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold)]"
                        : "border-[var(--gold)]/30 text-[var(--gold)] hover:bg-[var(--gold)]/10"
                    }`}
                    title="Edit FAQ"
                  >
                    <Pencil size={12} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setTranslationsItem(item)}
                    className="p-2 border border-[var(--border)] text-[var(--muted)] hover:text-[var(--gold)] hover:border-[var(--gold)]/40 text-[8px] uppercase font-bold tracking-wider rounded-lg transition-all cursor-pointer active:scale-95"
                    title="Manage per-language translations"
                  >
                    <Globe size={12} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteFaq(item.id)}
                    className="px-3 py-1.5 border border-red-500/30 text-red-500 hover:bg-red-500/10 text-[8px] uppercase font-bold tracking-wider rounded-lg shrink-0 cursor-pointer active:scale-95"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (faqList?.length || 0) > 0 ? (
          <div className="py-16 text-center text-xs text-[var(--muted)]">
            No FAQs match your search.
          </div>
        ) : (
          <AdminEmptyState
            icon={HelpCircle}
            title="No FAQs yet"
            description="Add your first question and answer with the form above — customers will see it on the FAQ page instantly."
          />
        )}
      </div>

      {/* Per-item translations modal */}
      <FaqTranslationsModal
        open={translationsItem !== null}
        onClose={() => setTranslationsItem(null)}
        item={translationsItem}
        onSaved={refetchFaqs}
      />
    </div>
  );
}
