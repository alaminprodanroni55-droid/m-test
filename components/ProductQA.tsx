// components/ProductQA.tsx
// Client component that provides an interactive community-driven Q&A directory for products.
// Allows authenticated members and guests to submit inquiries, vote on helpful answers,
// and receive verified responses from the official atelier team.
// Preloads initial questions to eliminate empty-state flashing upon tab activation.
// Includes topic categorization, live search filtering, and persistent helpful vote tracking.
// Fully white-labeled with dynamic brand resolution for universal domain compatibility.

"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { Search, ThumbsUp, Check, HelpCircle, ShieldCheck, UserCheck, MessageSquare, Sparkles } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";

import { useStableCallback } from "@/hooks/useStableCallback";
interface Answer {
  id: string;
  author: string;
  avatar?: string | null;
  role?: "atelier" | "community" | string;
  date: string; 
  content: string;
  helpfulCount: number;
}

interface Question {
  id: string;
  author: string;
  avatar?: string | null;
  date: string; 
  content: string;
  helpfulCount: number;
  answers: Answer[];
}

interface ProductQAProps {
  productId: number;
  initialQuestions?: Question[];
}

// Converts a timestamp string into a human-readable relative time format.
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
  if (diffInSecs < 60) return t("pdpComm.qa.justNow", "just now");
  if (diffInMins < 60) return t("pdpComm.qa.minsAgo", "{n}m ago").replace("{n}", String(diffInMins));
  if (diffInHours < 24) return t("pdpComm.qa.hoursAgo", "{n}h ago").replace("{n}", String(diffInHours));
  return t("pdpComm.qa.daysAgo", "{n}d ago").replace("{n}", String(diffInDays));
}

// Preset topic filters for common customer inquiry themes.
const TOPIC_FILTERS = [
  "All",
  "Sizing & Fit",
  "Shipping & Delivery",
  "Material & Quality",
  "Customization"
];

export function ProductQA({ productId, initialQuestions = [] }: ProductQAProps) {
  const { data: session } = useSession();
  const { showToast } = useFeedback();
  const { storeSettings } = useProducts();
  const { t, language } = useTranslation();

  const brandName = storeSettings?.storeName || "Atelier";

  const topicLabels: Record<string, string> = {
    All: t("pdpComm.qa.topicAll", "All"),
    "Sizing & Fit": t("pdpComm.qa.topicSizing", "Sizing & Fit"),
    "Shipping & Delivery": t("pdpComm.qa.topicShipping", "Shipping & Delivery"),
    "Material & Quality": t("pdpComm.qa.topicMaterial", "Material & Quality"),
    Customization: t("pdpComm.qa.topicCustom", "Customization"),
  };

  // Pre-populate state with server-rendered questions to avoid loading delay
  const [questions, setQuestions] = useState<Question[]>(initialQuestions);
  const [searchQuery, setSearchQuery] = useState("");
  const [topicFilter, setTopicFilter] = useState("All");

  // State for the new inquiry form.
  const [formOpen, setFormOpen] = useState(false);
  const [newAuthor, setNewAuthor] = useState("");
  const [newAvatar, setNewAvatar] = useState("");
  const [newContent, setNewContent] = useState("");
  const [votedItems, setVotedItems] = useState<Set<string>>(new Set());

  // Synchronize state if parent passes updated preloaded questions
  useEffect(() => {
    if (initialQuestions && initialQuestions.length > 0) {
      setQuestions((prev) => (prev.length === 0 ? initialQuestions : prev));
    }
  }, [initialQuestions]);

  // Load previously voted inquiries from localStorage to prevent duplicate votes across reloads.
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("atelier_voted_qa");
        if (stored) {
          setVotedItems(new Set(JSON.parse(stored)));
        }
      } catch (_e) {}
    }
  }, []);

  // State for community replies.
  const [replyingQuestionId, setReplyingQuestionId] = useState<string | null>(null);
  const [replyAuthor, setReplyAuthor] = useState("");
  const [replyContent, setReplyContent] = useState("");
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  // Pre-fill user details from authenticated session or patron account.
  const loadPatronProfile = useStableCallback(async () => {

      if (session?.user) {
        if (session.user.name) {
          if (!newAuthor) setNewAuthor(session.user.name);
          if (!replyAuthor) setReplyAuthor(session.user.name);
        }
        if (session.user.image && !newAvatar) setNewAvatar(session.user.image);

        try {
          const res = await fetch("/api/patron");
          if (res.ok) {
            const patronData = await res.json();
            if (patronData.name) {
              setNewAuthor(patronData.name);
              setReplyAuthor(patronData.name);
            }
            if (patronData.image) setNewAvatar(patronData.image);
          }
        } catch (e) {
          console.warn("[ProductQA] Failed to load patron profile data:", e);
        }
      }
  });

  useEffect(() => {
    void loadPatronProfile();
  }, [loadPatronProfile, session]);

  // Fetch full live questions for this product in the background
  const fetchQuestions = useCallback(async () => {
    try {
      const response = await fetch(`/api/questions?productId=${productId}`);
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data)) {
          setQuestions(data);
        }
      }
    } catch (err) {
      console.error("Failed to load questions:", err);
    }
  }, [productId]);

  useEffect(() => {
    void fetchQuestions();
  }, [productId, fetchQuestions]);

  // Filter inquiries by search query and topic.
  const filteredQA = useMemo(() => {
    let list = [...questions];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      list = list.filter(
        (q) =>
          q.content.toLowerCase().includes(query) ||
          q.author.toLowerCase().includes(query) ||
          q.answers.some((ans) => ans.content.toLowerCase().includes(query) || ans.author.toLowerCase().includes(query))
      );
    }

    if (topicFilter !== "All") {
      const t = topicFilter.toLowerCase();
      list = list.filter((q) => {
        const text = q.content.toLowerCase();
        if (t.includes("sizing")) return text.includes("size") || text.includes("fit") || text.includes("length") || text.includes("dimension");
        if (t.includes("shipping")) return text.includes("ship") || text.includes("deliver") || text.includes("arrive") || text.includes("courier");
        if (t.includes("material")) return text.includes("leather") || text.includes("cashmere") || text.includes("quality") || text.includes("fabric") || text.includes("material");
        if (t.includes("custom")) return text.includes("monogram") || text.includes("custom") || text.includes("engrave") || text.includes("gift");
        return true;
      });
    }

    return list;
  }, [questions, searchQuery, topicFilter]);

  // Handle helpful voting on questions with local storage persistence.
  const handleQuestionVote = async (qId: string) => {
    if (votedItems.has(qId)) {
      showToast(t("pdpComm.qa.toastAlreadyVotedQ", "You have already voted on this inquiry."), "info");
      return;
    }
    try {
      const response = await fetch(`/api/questions?questionId=${qId}`, { method: "PATCH" });
      if (response.ok) {
        setQuestions(prev => prev.map(q => q.id === qId ? { ...q, helpfulCount: q.helpfulCount + 1 } : q));
        setVotedItems(prev => { 
          const next = new Set(prev).add(qId);
          if (typeof window !== "undefined") {
            localStorage.setItem("atelier_voted_qa", JSON.stringify(Array.from(next)));
          }
          return next; 
        });
        showToast(t("pdpComm.qa.toastFeedbackThanks", "Feedback registered. Thank you."), "success");
      } else if (response.status === 409) {
        showToast(t("pdpComm.qa.toastAlreadyVotedQ", "You have already voted on this inquiry."), "info");
      } else {
        showToast(t("pdpComm.qa.toastError", "Something went wrong."), "error");
      }
    } catch (_err) {
      showToast(t("pdpComm.qa.toastError", "Something went wrong."), "error");
    }
  };

  // Handle helpful voting on answers with local storage persistence.
  const handleAnswerVote = async (qId: string, ansId: string) => {
    if (votedItems.has(ansId)) {
      showToast(t("pdpComm.qa.toastAlreadyVotedA", "You have already voted on this response."), "info");
      return;
    }
    try {
      const response = await fetch(`/api/questions?answerId=${ansId}`, { method: "PATCH" });
      if (response.ok) {
        setQuestions(prev => prev.map(q => {
          if (q.id === qId) {
            return {
              ...q,
              answers: q.answers.map(ans => ans.id === ansId ? { ...ans, helpfulCount: ans.helpfulCount + 1 } : ans)
            };
          }
          return q;
        }));
        setVotedItems(prev => { 
          const next = new Set(prev).add(ansId);
          if (typeof window !== "undefined") {
            localStorage.setItem("atelier_voted_qa", JSON.stringify(Array.from(next)));
          }
          return next; 
        });
        showToast(t("pdpComm.qa.toastFeedbackThanks", "Feedback registered. Thank you."), "success");
      } else if (response.status === 409) {
        showToast(t("pdpComm.qa.toastAlreadyVotedA", "You have already voted on this response."), "info");
      } else {
        showToast(t("pdpComm.qa.toastError", "Something went wrong."), "error");
      }
    } catch (_err) {
      showToast(t("pdpComm.qa.toastError", "Something went wrong."), "error");
    }
  };

  // Submit a new product inquiry.
  const handleQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAuthor.trim() || !newContent.trim()) {
      showToast(t("pdpComm.qa.toastFieldsRequired", "Please complete all required fields before submitting."), "error");
      return;
    }

    try {
      const response = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          productId, 
          author: newAuthor, 
          avatar: newAvatar || session?.user?.image || null,
          content: newContent 
        }),
      });

      if (response.ok) {
        // Public inquiries enter the "Pending" moderation state; they only
        // appear in the public directory once an administrator approves them.
        showToast(t("pdpComm.qa.toastSubmittedPending", "Inquiry submitted! It will appear in the directory once approved by our team."), "success");
        setNewContent(""); 
        setFormOpen(false);
      } else {
        showToast(t("pdpComm.qa.toastError", "Something went wrong."), "error");
      }
    } catch (_err) {
      showToast(t("pdpComm.qa.toastError", "Something went wrong."), "error");
    }
  };

  // Submit a community answer to an existing question.
  const handleCommunityAnswerSubmit = async (questionId: string, e: React.FormEvent) => {
    e.preventDefault();
    if (!replyAuthor.trim() || !replyContent.trim()) {
      showToast(t("pdpComm.qa.toastNameRequired", "Please enter your name and answer."), "error");
      return;
    }

    setIsSubmittingReply(true);
    try {
      const response = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId,
          author: replyAuthor,
          avatar: session?.user?.image || null,
          role: "community",
          content: replyContent,
        }),
      });

      if (response.ok) {
        // Community answers are moderated; the patron sees a confirmation and
        // the answer becomes public after approval.
        showToast(t("pdpComm.qa.toastAnswerPending", "Thank you! Your answer was submitted and will appear once approved by our team."), "success");
        setReplyContent("");
        setReplyingQuestionId(null);
        await fetchQuestions();
      } else {
        showToast(t("pdpComm.qa.toastAnswerFailed", "Failed to post answer."), "error");
      }
    } catch (_err) {
      showToast(t("pdpComm.qa.toastAnswerFailed", "Failed to post answer."), "error");
    } finally {
      setIsSubmittingReply(false);
    }
  };

  return (
    <div className="mt-20 border-t border-[var(--border)] pt-16 font-sans">
      <div className="text-left mb-10">
        <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-semibold">
          {t("pdpComm.qa.tag", "Artisanal Dialogues")}
        </span>
        <h2 className="text-2xl md:text-3xl font-normal font-serif text-[var(--text)] tracking-wide">
          {t("pdpComm.qa.title", "Patron Correspondence & Q&A")}
        </h2>
        <div className="luxe-hairline w-10 mt-4" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Sidebar directory info */}
        <div className="lg:col-span-4 bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl p-6 shadow-sm text-left">
          <span className="text-sm font-serif text-[var(--text)] block uppercase tracking-wider mb-2 font-semibold">
            {t("pdpComm.qa.directoryTitle", "Inquiry Directory")}
          </span>
          <p className="text-xs text-[var(--muted)] leading-relaxed mb-6 font-light">
            {t("pdpComm.qa.directoryDesc", "Have questions regarding specifications, sizing fitment, or raw material heritage? Ask our specialist curators or community.")}
          </p>

          <div className="p-4 bg-[var(--bg)] border border-[var(--border)] rounded-xl flex items-start gap-2.5 mb-6 text-xs text-[var(--muted)] leading-relaxed font-light">
            <ShieldCheck size={16} className="text-[var(--gold)] shrink-0 mt-0.5" />
            <span>
              {t("pdpComm.qa.trustNote", "All responses labeled with Atelier represent formal specifications backed by {brand}.").replace("{brand}", brandName)}
            </span>
          </div>

          <button 
            type="button"
            onClick={() => setFormOpen(!formOpen)} 
            className="w-full py-3 bg-[var(--gold)] border border-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] font-sans text-[10px] font-bold tracking-[0.2em] uppercase transition-all duration-300 rounded-xl cursor-pointer shadow-sm active:scale-95"
          >
            {formOpen ? t("pdpComm.qa.closeCta", "Close Inquiry Form") : t("pdpComm.qa.inquireCta", "Inquire at Atelier")}
          </button>
        </div>

        {/* Main Q&A stream and interactive form */}
        <div className="lg:col-span-8 flex flex-col gap-6 text-left">
          {/* Search and topic filter bar */}
          <div className="flex flex-col gap-3 border-b border-[var(--border)] pb-4">
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
              <div className="relative w-full sm:max-w-xs">
                <input 
                  type="text" 
                  placeholder={t("pdpComm.qa.searchPlaceholder", "Search Q&A database...")} 
                  value={searchQuery} 
                  onChange={(e) => setSearchQuery(e.target.value)} 
                  className="w-full bg-[var(--card-bg)] border border-[var(--border)] px-3.5 py-2 pl-9 rounded-xl text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-light" 
                />
                <Search size={13} className="absolute left-3.5 top-3 text-[var(--muted)]" />
              </div>
              <span className="text-[10px] text-[var(--muted)] font-semibold uppercase tracking-wider">
                {t("pdpComm.qa.foundCount", "{count} conversations found").replace("{count}", String(filteredQA.length))}
              </span>
            </div>

            {/* Topic pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
              <span className="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold shrink-0 mr-1">
                {t("pdpComm.qa.topicsLabel", "Topics:")}
              </span>
              {TOPIC_FILTERS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setTopicFilter(topic)}
                  className={`px-3 py-1 rounded-full text-[8.5px] font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap active:scale-95 ${
                    topicFilter === topic
                      ? "bg-[var(--gold)] text-black font-extrabold shadow-sm"
                      : "bg-[var(--card-bg)] text-[var(--text)]/70 hover:text-[var(--gold)] border border-[var(--border)]"
                  }`}
                >
                  {topicLabels[topic]}
                </button>
              ))}
            </div>
          </div>

          {/* New inquiry submission form */}
          {formOpen && (
            <form onSubmit={handleQuestionSubmit} className="bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl p-5 md:p-6 flex flex-col gap-4 animate-fadein shadow-sm">
              <div className="flex justify-between items-center border-b border-[var(--border)]/40 pb-3">
                <h3 className="font-serif text-sm font-semibold uppercase tracking-wider text-[var(--text)]">
                  {t("pdpComm.qa.formTitle", "Submit an Inquiry")}
                </h3>
                {session?.user && (
                  <span className="text-[8px] uppercase tracking-wider text-green-600 bg-green-500/10 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                    <UserCheck size={10} /> {t("pdpComm.qa.signedIn", "Account Signed In")}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">{t("pdpComm.qa.nameLabel", "Your Full Name")}</label>
                <input 
                  type="text" 
                  required 
                  value={newAuthor} 
                  onChange={(e) => setNewAuthor(e.target.value)} 
                  placeholder={t("pdpComm.qa.namePlaceholder", "e.g. Sterling Cooper")} 
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]" 
                />
              </div>

              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">{t("pdpComm.qa.questionLabel", "Your Question / Inquiry")}</label>
                <textarea 
                  rows={4} 
                  required 
                  value={newContent} 
                  onChange={(e) => setNewContent(e.target.value)} 
                  placeholder={t("pdpComm.qa.questionPlaceholder", "Ask about dimensions, leather source or custom specifications...")} 
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl p-3.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] resize-none font-light" 
                />
              </div>

              <button type="submit" className="py-3 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer mt-1 border border-transparent hover:border-[var(--gold)]">
                {t("pdpComm.qa.submitCta", "Inquire Atelier \u2794")}
              </button>
            </form>
          )}

          {/* Q&A stream */}
          <div className="flex flex-col gap-5">
            {filteredQA.length > 0 ? (
              filteredQA.map((q) => (
                <div key={q.id} className="p-5 border border-[var(--border)] rounded-2xl bg-[var(--card-bg)] flex flex-col gap-4 hover:border-[var(--gold)]/30 transition-colors shadow-sm">
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex items-start gap-3">
                      <div className="relative w-8 h-8 rounded-full overflow-hidden border border-[var(--border)] bg-[var(--bg)] shrink-0 flex items-center justify-center font-serif text-[10px] text-[var(--gold)] font-bold select-none">
                        {q.avatar ? (
                          <Image src={q.avatar} alt={q.author} fill sizes="32px" className="object-cover" />
                        ) : (
                          q.author.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="font-serif text-xs font-semibold text-[var(--text)]">{q.author}</span>
                        <span className="text-[8px] text-[var(--muted)] mt-0.5">{formatRelativeTime(q.date, language, t)}</span>
                      </div>
                    </div>
                    <button 
                      type="button"
                      onClick={() => handleQuestionVote(q.id)} 
                      className={`inline-flex items-center gap-1.5 text-[8px] uppercase tracking-wider font-bold transition-colors cursor-pointer ${votedItems.has(q.id) ? "text-[var(--gold)]" : "text-[var(--text)]/60 hover:text-[var(--gold)]"}`}
                    >
                      <ThumbsUp size={10} /> {t("pdpComm.qa.helpfulCta", "Helpful ({count})").replace("{count}", String(q.helpfulCount))}
                    </button>
                  </div>

                  <div className="pl-11 text-left flex items-start gap-2">
                    <HelpCircle size={15} className="text-[var(--gold)] shrink-0 mt-0.5" />
                    <p className="text-xs text-[var(--text)] font-semibold leading-relaxed">{q.content}</p>
                  </div>

                  {/* Answers stream */}
                  {q.answers.length > 0 ? (
                    <div className="flex flex-col gap-3 pl-11 border-t border-[var(--border)]/40 pt-3">
                      {q.answers.map((ans) => (
                        <div key={ans.id} className="flex flex-col gap-2">
                          <div className="flex justify-between items-start gap-4">
                            <div className="flex items-start gap-2.5">
                              <div className="relative w-7 h-7 rounded-full overflow-hidden border border-[var(--border)] bg-[var(--bg)] shrink-0 flex items-center justify-center font-serif text-[9px] text-[var(--gold)] font-bold select-none">
                                {ans.avatar ? (
                                  <Image src={ans.avatar} alt={ans.author} fill sizes="28px" className="object-cover" />
                                ) : (
                                  ans.author.slice(0, 2).toUpperCase()
                                )}
                              </div>
                              <div className="flex flex-col text-left">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-serif text-xs font-semibold text-[var(--text)]">{ans.author}</span>
                                  {ans.role === "atelier" ? (
                                    <span className="inline-flex items-center gap-0.5 text-[7px] font-bold text-green-600 bg-green-500/10 px-1.5 py-0.5 rounded-full uppercase tracking-widest border border-green-500/20">
                                      <Check size={7} strokeWidth={4} /> {t("pdpComm.qa.officialBadge", "Atelier Official")}
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-0.5 text-[7px] font-bold text-[var(--gold)] bg-[var(--gold)]/10 px-1.5 py-0.5 rounded-full uppercase tracking-widest border border-[var(--gold)]/20">
                                      {t("pdpComm.qa.communityBadge", "Community")}
                                    </span>
                                  )}
                                </div>
                                <span className="text-[8px] text-[var(--muted)] mt-0.5">{formatRelativeTime(ans.date, language, t)}</span>
                              </div>
                            </div>
                            <button 
                              type="button"
                              onClick={() => handleAnswerVote(q.id, ans.id)} 
                              className={`inline-flex items-center gap-1.5 text-[8px] uppercase tracking-wider font-bold transition-colors cursor-pointer ${votedItems.has(ans.id) ? "text-[var(--gold)]" : "text-[var(--text)]/60 hover:text-[var(--gold)]"}`}
                            >
                              <ThumbsUp size={10} /> {t("pdpComm.qa.helpfulCta", "Helpful ({count})").replace("{count}", String(ans.helpfulCount))}
                            </button>
                          </div>
                          <div className="pl-9 text-left">
                            <p className="text-xs text-[var(--muted)] leading-relaxed font-light">{ans.content}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="pl-11 py-2 text-left text-[10px] text-[var(--muted)] font-serif italic">
                      {t("pdpComm.qa.awaiting", "Inquiry received. Awaiting official response from the Atelier or community.")}
                    </div>
                  )}

                  {/* Community answer submission trigger */}
                  <div className="pl-11 pt-2 border-t border-[var(--border)]/30 flex flex-col items-start gap-2">
                    {replyingQuestionId !== q.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingQuestionId(q.id);
                          setReplyContent("");
                        }}
                        className="text-[9px] uppercase tracking-wider font-bold text-[var(--gold)] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <MessageSquare size={11} /> {t("pdpComm.qa.answerCta", "Answer This Question (Community)")}
                      </button>
                    ) : (
                      <form onSubmit={(e) => handleCommunityAnswerSubmit(q.id, e)} className="w-full p-3 bg-[var(--bg)]/50 border border-[var(--gold)]/30 rounded-xl space-y-2.5 text-xs animate-fadein">
                        <div className="flex justify-between items-center border-b border-[var(--border)]/40 pb-1.5">
                          <span className="text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold flex items-center gap-1">
                            <Sparkles size={10} /> {t("pdpComm.qa.postAnswer", "Post Community Answer")}
                          </span>
                          <button
                            type="button"
                            onClick={() => setReplyingQuestionId(null)}
                            className="text-red-500 hover:text-white font-bold text-xs cursor-pointer p-0.5"
                          >
                            ✕
                          </button>
                        </div>

                        <div>
                          <input
                            type="text"
                            required
                            value={replyAuthor}
                            onChange={(e) => setReplyAuthor(e.target.value)}
                            placeholder={t("pdpComm.qa.replyNamePlaceholder", "Your Name (e.g. Sarah M.)")}
                            className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
                          />
                        </div>

                        <textarea
                          rows={2}
                          required
                          value={replyContent}
                          onChange={(e) => setReplyContent(e.target.value)}
                          placeholder={t("pdpComm.qa.replyPlaceholder", "Share your experience or answer this question...")}
                          className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg p-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] resize-none font-light"
                        />

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setReplyingQuestionId(null)}
                            className="px-3 py-1.5 border border-[var(--border)] text-[8.5px] uppercase font-bold text-[var(--muted)] rounded-lg"
                          >
                            {t("pdpComm.qa.cancel", "Cancel")}
                          </button>
                          <button
                            type="submit"
                            disabled={isSubmittingReply}
                            className="px-4 py-1.5 bg-[var(--gold)] text-black hover:bg-white text-[8.5px] font-bold uppercase tracking-widest rounded-lg transition-all cursor-pointer shadow-sm active:scale-95 disabled:opacity-50"
                          >
                            {isSubmittingReply ? t("pdpComm.qa.posting", "Posting...") : t("pdpComm.qa.submitAnswer", "Submit Answer \u2794")}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-10 border border-dashed border-[var(--border)] rounded-2xl bg-[var(--bg)]/10 text-xs text-[var(--muted)] select-none">
                {t("pdpComm.qa.empty", "No active Q&A conversations found matching your search.")}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
