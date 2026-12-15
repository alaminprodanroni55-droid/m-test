// components/admin/QATab.tsx
// This client component provides the administrative interface for managing
// product questions and answers (Q&A). It displays a list of customer questions
// with their associated product and existing answers (if any). Admin users can
// post official "Atelier" answers to unanswered questions, delete individual
// answers or entire questions, and search through the Q&A directory. The component
// integrates with the Q&A API for CRUD operations.

"use client";

import "react";
import {HelpCircle, Search} from "lucide-react";
import type { QATabProps, AdminQuestion, AdminQuestionAnswer } from "@/types/admin";
import type { Product } from "@/types/ecommerce";

import { confirmAction } from "@/lib/confirm";

import AdminEmptyState from "@/components/admin/AdminEmptyState";
export default function QATab({
  adminQuestions = [],
  answeringQuestion,
  atelierAnswerText,
  fetchAdminQuestions,
  isLoadingQA,
  qaSearchQuery,
  setAdminQuestions,
  setAnsweringQuestion,
  setAtelierAnswerText,
  setQaSearchQuery,
  showConfirm,
  showToast,
  products = [],
}: QATabProps) {
  // Approves or hides a question through the moderation status field. Only
  // "Approved" questions are served to the storefront.
  const setQuestionStatus = async (q: AdminQuestion, status: "Approved" | "Hidden") => {
    try {
      const res = await fetch(`/api/questions?questionId=${q.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const updated: AdminQuestion = await res.json();
        setAdminQuestions((prev: AdminQuestion[]) =>
          prev.map((item: AdminQuestion) => (item.id === q.id ? updated : item))
        );
        showToast(
          status === "Approved"
            ? "Question approved and visible on the storefront."
            : "Question hidden from the storefront.",
          "info"
        );
      } else {
        showToast("Failed to update question status.", "error");
      }
    } catch {
      showToast("Connection error while updating question status.", "error");
    }
  };

  // Approves a pending community answer so it becomes publicly visible.
  const setAnswerStatus = async (ans: AdminQuestionAnswer, status: "Approved") => {
    try {
      const res = await fetch(`/api/questions?answerId=${ans.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const updated: AdminQuestionAnswer = await res.json();
        setAdminQuestions((prev: AdminQuestion[]) =>
          prev.map((item: AdminQuestion) =>
            item.id === ans.questionId
              ? {
                  ...item,
                  answers: item.answers.map((a: AdminQuestionAnswer) =>
                    a.id === ans.id ? updated : a
                  ),
                }
              : item
          )
        );
        showToast("Answer approved and visible on the storefront.", "info");
      } else {
        showToast("Failed to update answer status.", "error");
      }
    } catch {
      showToast("Connection error while updating answer status.", "error");
    }
  };

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm animate-fadein text-left font-sans">
      {/* Header section */}
      <div className="p-6 border-b border-[var(--border)] flex justify-between items-center">
        <div>
          <h3 className="font-serif text-lg text-[var(--text)] font-normal">
            Patron Q&amp;A &amp; Atelier Responses
          </h3>
          <p className="text-xs text-[var(--muted)] mt-1">
            Answer product inquiries directly as Atelier Support, edit, or remove questions.
          </p>
        </div>
      </div>

      {/* Search and filtering bar */}
      <div className="p-4 bg-[var(--bg)]/30 border-b border-[var(--border)]/60 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-md">
          <input
            type="text"
            placeholder="Search questions by author or content..."
            value={qaSearchQuery}
            onChange={(e) => setQaSearchQuery(e.target.value)}
            className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 pl-9 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
          />
          <Search size={13} className="absolute left-3 top-3 text-[var(--muted)]" />
        </div>
        <span className="text-[10px] text-[var(--muted)] uppercase font-semibold">
          {adminQuestions?.length || 0} total questions logged
        </span>
      </div>

      {/* Q&A list content */}
      {isLoadingQA ? (
        <div className="py-20 text-center text-xs text-[var(--gold)] font-bold uppercase tracking-widest animate-pulse">
          Retrieving Q&amp;A directory...
        </div>
      ) : adminQuestions && adminQuestions.length > 0 ? (
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {adminQuestions
            .filter(
              (q: AdminQuestion) =>
                !qaSearchQuery.trim() ||
                q.author.toLowerCase().includes(qaSearchQuery.toLowerCase()) ||
                q.content.toLowerCase().includes(qaSearchQuery.toLowerCase())
            )
            .map((q: AdminQuestion) => {
              const matchedProd = products.find((p: Product) => p.id === q.productId);

              return (
                <div
                  key={q.id}
                  className="p-4 border border-[var(--border)] rounded-2xl bg-[var(--bg)]/30 space-y-3 relative flex flex-col justify-between"
                >
                  <div>
                    {/* Question header: product info and author */}
                    <div className="flex justify-between items-start border-b border-[var(--border)]/40 pb-2.5">
                      <div className="space-y-0.5 min-w-0">
                        <span className="text-[8px] font-bold uppercase tracking-widest text-[var(--gold)] block">
                          Target Product: {matchedProd ? matchedProd.title : `#ID ${q.productId}`}
                        </span>
                        <h5 className="font-serif text-xs font-bold text-[var(--text)]">
                          {q.author}
                        </h5>
                        {q.status && q.status !== "Approved" && (
                          <span
                            className={`text-[8px] uppercase font-bold ${
                              q.status === "Pending" ? "text-amber-600" : "text-red-500"
                            }`}
                          >
                            {q.status === "Pending" ? "Pending review" : "Hidden"}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Question content */}
                    <div className="pt-2 text-xs space-y-1">
                      <p className="text-xs font-semibold text-[var(--text)] leading-relaxed">
                        &ldquo;{q.content}&rdquo;
                      </p>
                    </div>

                    {/* Existing answers section */}
                    {q.answers && q.answers.length > 0 ? (
                      <div className="mt-3 p-3 bg-[var(--card-bg)] border border-[var(--border)]/60 rounded-xl space-y-2">
                        <span className="text-[8px] uppercase tracking-widest text-green-600 font-bold block">
                          Existing Answers ({q.answers.length}):
                        </span>
                        {q.answers.map((ans: AdminQuestionAnswer) => (
                          <div
                            key={ans.id}
                            className="text-[10px] border-t border-[var(--border)]/30 pt-1.5 flex justify-between items-start gap-2"
                          >
                            <div>
                              <span className="font-bold text-[var(--gold)] block">
                                {ans.author} ({ans.role}):
                              </span>
                              {ans.status && ans.status !== "Approved" && (
                                <span className="text-[8px] uppercase font-bold text-amber-600 block">
                                  {ans.status === "Pending" ? "Pending review" : ans.status}
                                </span>
                              )}
                              <p className="text-[var(--text)] font-light italic">{ans.content}</p>
                            </div>
                            <div className="flex flex-col items-end gap-1 shrink-0">
                              {ans.status && ans.status !== "Approved" && (
                                <button
                                  type="button"
                                  onClick={() => setAnswerStatus(ans, "Approved")}
                                  className="text-green-600 font-bold hover:underline text-[8px] uppercase cursor-pointer"
                                >
                                  Approve
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={async () => {
                                  if (confirmAction("Delete this answer?")) {
                                    try {
                                      const res = await fetch(`/api/questions?answerId=${ans.id}`, {
                                        method: "DELETE",
                                      });
                                      if (res.ok) {
                                        fetchAdminQuestions();
                                        showToast("Answer deleted.", "info");
                                      } else {
                                        showToast("Failed to delete answer.", "error");
                                      }
                                    } catch {
                                      showToast("Failed to delete answer.", "error");
                                    }
                                  }
                                }}
                                className="text-red-500 font-bold hover:underline shrink-0 text-[8px] cursor-pointer"
                              >
                                ×
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[9px] text-amber-600 font-bold uppercase block mt-2 animate-pulse">
                        ⚠️ Needs Atelier Answer
                      </span>
                    )}
                  </div>

                  {/* Action buttons: post answer or delete question */}
                  <div className="border-t border-[var(--border)]/40 pt-3 flex items-center justify-between gap-2 text-[9px] uppercase font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setAnsweringQuestion(q);
                        setAtelierAnswerText("");
                      }}
                      className="text-[var(--gold)] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      💬 Post Official Atelier Answer
                    </button>

                    <div className="flex items-center gap-2">
                      {q.status !== "Approved" && (
                        <button
                          type="button"
                          onClick={() => setQuestionStatus(q, "Approved")}
                          className="text-green-600 hover:underline cursor-pointer"
                        >
                          Approve
                        </button>
                      )}
                      {q.status !== "Hidden" && (
                        <button
                          type="button"
                          onClick={() => setQuestionStatus(q, "Hidden")}
                          className="text-[var(--muted)] hover:underline cursor-pointer"
                        >
                          Hide
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          showConfirm({
                            title: "Delete Question",
                            message: `Delete question by ${q.author}?`,
                            onConfirm: async () => {
                              try {
                                const res = await fetch(`/api/questions?questionId=${q.id}`, {
                                  method: "DELETE",
                                });
                                if (res.ok) {
                                  setAdminQuestions((prev: AdminQuestion[]) =>
                                    prev.filter((item: AdminQuestion) => item.id !== q.id)
                                  );
                                  showToast("Question removed from database.", "info");
                                } else {
                                  showToast("Failed to delete question.", "error");
                                }
                              } catch {
                                showToast("Failed to delete question.", "error");
                              }
                            },
                          });
                        }}
                        className="text-red-500 hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      ) : (
<AdminEmptyState
          icon={HelpCircle}
          title="No customer questions yet"
          description="Product Q&As submitted from the storefront will appear here for public answers."
        />
      )}

      {/* Modal for posting an official Atelier answer */}
      {answeringQuestion && (
        <div
          onClick={() => setAnsweringQuestion(null)}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[400] flex items-center justify-center p-4 animate-fadein select-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl p-6 w-full max-w-md shadow-2xl relative text-left"
          >
            <button
              type="button"
              onClick={() => setAnsweringQuestion(null)}
              className="absolute top-4 right-4 text-[var(--muted)] hover:text-white cursor-pointer"
            >
              ✕
            </button>

            <span className="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block mb-1">
              Official Response
            </span>
            <h4 className="font-serif text-sm font-semibold text-[var(--text)] mb-3">
              Answer {answeringQuestion.author}&apos;s Question
            </h4>

            {/* Display the original question for reference */}
            <div className="p-3 bg-[var(--bg)] border border-[var(--border)] rounded-xl mb-4 text-xs italic text-[var(--muted)]">
              &ldquo;{answeringQuestion.content}&rdquo;
            </div>

            {/* Form to submit the answer */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const res = await fetch("/api/questions", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      questionId: answeringQuestion.id,
                      author: "Atelier Support",
                      role: "atelier",
                      content: atelierAnswerText,
                    }),
                  });

                  if (res.ok) {
                    showToast("Official Atelier Answer published!", "success");
                    fetchAdminQuestions();
                    setAnsweringQuestion(null);
                  }
                } catch {
                  showToast("Failed to post answer.", "error");
                }
              }}
              className="space-y-3.5 text-xs"
            >
              <textarea
                rows={4}
                required
                value={atelierAnswerText}
                onChange={(e) => setAtelierAnswerText(e.target.value)}
                placeholder="Write official specifications or answer..."
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl p-3 text-xs focus:outline-none focus:border-[var(--gold)] resize-none"
              />
              <button
                type="submit"
                className="w-full py-2.5 bg-[var(--gold)] text-black font-bold uppercase tracking-widest text-[9px] rounded-xl hover:bg-white transition-colors cursor-pointer"
              >
                Publish Atelier Answer ➔
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
