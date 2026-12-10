// components/admin/FaqTab.tsx
// This client component provides an administrative interface for managing
// frequently asked questions (FAQs). It includes a form to add new FAQ entries
// (question and answer), and a list of existing FAQ items with delete functionality.
// The component is fully controlled via props and integrates with the admin API.

"use client";

import React from "react";
import { HelpCircle } from "lucide-react";

import AdminEmptyState from "@/components/admin/AdminEmptyState";

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

interface FaqTabProps {
  faqList: FaqItem[];
  handleCreateFaq: (e: React.FormEvent) => void;
  handleDeleteFaq: (id: string) => void;
  isLoadingFaq: boolean;
  newFaqAnswer: string;
  newFaqQuestion: string;
  setNewFaqAnswer: (value: string) => void;
  setNewFaqQuestion: (value: string) => void;
}

export default function FaqTab({
  faqList,
  handleCreateFaq,
  handleDeleteFaq,
  isLoadingFaq,
  newFaqAnswer,
  newFaqQuestion,
  setNewFaqAnswer,
  setNewFaqQuestion,
}: FaqTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadein text-left font-sans">
      {/* Form panel for adding a new FAQ */}
      <div className="lg:col-span-5 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 shadow-sm">
        <h3 className="font-serif text-lg text-[var(--text)] font-normal border-b border-[var(--border)] pb-3 mb-5">
          Add New FAQ Question
        </h3>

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
            + Publish FAQ
          </button>
        </form>
      </div>

      {/* List of existing FAQs with delete actions */}
      <div className="lg:col-span-7 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm p-6">
        <div className="border-b border-[var(--border)] pb-3 mb-5">
          <h3 className="font-serif text-lg text-[var(--text)] font-normal">Active FAQ Directory</h3>
        </div>

        {isLoadingFaq ? (
          <div className="py-16 text-center text-xs text-[var(--gold)] font-bold uppercase tracking-widest animate-pulse">
            Retrieving FAQs...
          </div>
        ) : faqList.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            {faqList.map((item: FaqItem) => (
              <div
                key={item.id}
                className="p-4 border border-[var(--border)] rounded-2xl bg-[var(--bg)]/30 flex items-start justify-between gap-4"
              >
                <div className="space-y-1 min-w-0 text-left">
                  <h4 className="font-serif text-xs font-semibold text-[var(--text)]">{item.question}</h4>
                  <p className="text-[10px] text-[var(--muted)] font-light leading-relaxed">{item.answer}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteFaq(item.id)}
                  className="px-3 py-1.5 border border-red-500/30 text-red-500 hover:bg-red-500/10 text-[8px] uppercase font-bold tracking-wider rounded-lg shrink-0 cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        ) : (
          <AdminEmptyState
            icon={HelpCircle}
            title="No FAQs yet"
            description="Add your first question and answer with the form above — customers will see it on the FAQ page instantly."
          />
        )}
      </div>
    </div>
  );
}
