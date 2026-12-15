// components/admin/InquiryDetailModal.tsx
// This modal component displays the full details of a customer inquiry or
// support ticket. It is triggered from the InquiriesTab and shows the sender's
// name, email, subject, and the full message body. Opening a New message
// marks it Read automatically, and the admin can resolve it from here. The
// modal also provides a quick action to reply to the customer via email using
// the mailto protocol. It is a controlled component that receives the
// selected inquiry and a setter function as props.

"use client";

import { useEffect } from "react";
import type { InquiryDetailModalProps } from "@/types/admin";

export default function InquiryDetailModal({ selectedInquiry, setSelectedInquiry, markInquiryStatus }: InquiryDetailModalProps) {
  // Opening a New message marks it Read so the registry reflects what the
  // team has actually seen.
  useEffect(() => {
    if (selectedInquiry && (selectedInquiry.status || "New") === "New" && markInquiryStatus) {
      markInquiryStatus(selectedInquiry.id, "Read");
    }
  }, [selectedInquiry, markInquiryStatus]);

  // If no inquiry is selected, render nothing to avoid an empty modal.
  if (!selectedInquiry) return null;

  const status = selectedInquiry.status || "New";

  return (
    <>
      {/* Backdrop overlay that closes the modal when clicked */}
      <div onClick={() => setSelectedInquiry(null)} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[300] animate-fadein" />
      
      {/* Modal container with a max width and centered positioning */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[95%] max-w-lg bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl p-6 shadow-2xl z-[350] animate-fadein text-left font-sans">
        
        {/* Modal header with title, status badge, and close button */}
        <div className="flex justify-between items-center mb-5 pb-3 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <h3 className="font-serif text-lg font-medium text-[var(--text)]">Customer Correspondence</h3>
            <span
              className={`text-[8px] uppercase font-bold tracking-wider px-2 py-0.5 rounded border ${
                status === "New"
                  ? "bg-amber-500/10 text-amber-600 border-amber-500/40"
                  : status === "Resolved"
                  ? "bg-green-500/10 text-green-600 border-green-500/40"
                  : "bg-[var(--bg)] text-[var(--muted)] border-[var(--border)]"
              }`}
            >
              {status}
            </span>
          </div>
          <button 
            type="button" 
            onClick={() => setSelectedInquiry(null)} 
            className="text-[var(--muted)] hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>
        
        {/* Inquiry details displayed in a structured layout */}
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[var(--bg)]/35 p-3 rounded-lg border border-[var(--border)]/40">
              <span className="text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold block mb-1">Sender Name</span>
              <span className="text-[11px] font-semibold text-[var(--text)]">{selectedInquiry.name}</span>
            </div>
            <div className="bg-[var(--bg)]/35 p-3 rounded-lg border border-[var(--border)]/40">
              <span className="text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold block mb-1">Email Address</span>
              <span className="text-[11px] font-semibold text-[var(--gold)]">{selectedInquiry.email}</span>
            </div>
          </div>

          <div className="bg-[var(--bg)]/35 p-3 rounded-lg border border-[var(--border)]/40">
            <span className="text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold block mb-1">Inquiry Subject</span>
            <span className="text-[11px] font-semibold text-[var(--text)]">{selectedInquiry.subject}</span>
          </div>

          <div className="bg-[var(--bg)]/35 p-4 rounded-lg border border-[var(--border)]/40">
            <span className="text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold block mb-2">Message Body</span>
            <p className="text-[11px] text-[var(--text)]/90 leading-relaxed font-light whitespace-pre-line max-h-48 overflow-y-auto no-scrollbar">
              {selectedInquiry.message}
            </p>
          </div>
        </div>

        {/* Action buttons: reply via email and resolve the ticket */}
        <div className="grid grid-cols-2 gap-3 mt-6">
          <a 
            href={`mailto:${selectedInquiry.email}?subject=RE: ${encodeURIComponent(selectedInquiry.subject)}`}
            className="w-full py-3 bg-[var(--gold)] text-black font-bold uppercase tracking-widest text-[10px] rounded-xl hover:bg-white transition-colors text-center block animate-fadein"
          >
            Reply via Email ➔
          </a>
          {status !== "Resolved" && markInquiryStatus ? (
            <button
              type="button"
              onClick={() => markInquiryStatus(selectedInquiry.id, "Resolved")}
              className="w-full py-3 border border-green-500/40 bg-green-500/10 text-green-600 hover:bg-green-500/20 font-bold uppercase tracking-widest text-[10px] rounded-xl transition-colors"
            >
              Mark Resolved ✓
            </button>
          ) : (
            <button
              type="button"
              disabled
              className="w-full py-3 border border-green-500/40 bg-green-500/10 text-green-600 font-bold uppercase tracking-widest text-[10px] rounded-xl cursor-default opacity-80"
            >
              Resolved ✓
            </button>
          )}
        </div>
      </div>
    </>
  );
}
