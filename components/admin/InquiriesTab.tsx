// components/admin/InquiriesTab.tsx
// This client component renders the administrative interface for managing
// customer inquiries and support tickets. It displays a table of all incoming
// contact messages with sender details, subject, and date received. Each row
// includes actions to read the full message (opens a detail modal) or delete
// the inquiry. The component receives data and handlers via props, making it
// fully controlled by the parent dashboard component.

"use client";

import { MessageSquare } from "lucide-react";
import "react";
import type { InquiriesTabProps, AdminContactMessage } from "@/types/admin";

import AdminEmptyState from "@/components/admin/AdminEmptyState";

export default function InquiriesTab({
  handleDeleteInquiry,
  inquiries,
  isLoadingInquiries,
  setSelectedInquiry,
}: InquiriesTabProps) {
  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm animate-fadein text-left">
      <div className="p-6 border-b border-[var(--border)]">
        <h3 className="font-serif text-lg text-[var(--text)] font-normal">Customer Inquiry Registry</h3>
        <p className="text-xs text-[var(--muted)] mt-1">Read support tickets and correspond directly with VIP patrons.</p>
      </div>

      {isLoadingInquiries ? (
        <div className="py-20 text-center text-xs text-[var(--gold)] font-bold uppercase tracking-widest animate-pulse">
          Atelier is retrieving messages...
        </div>
      ) : inquiries.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--gold)] uppercase tracking-widest font-semibold bg-[var(--bg)]/30">
                <th className="py-4 px-6">Sender Info</th>
                <th className="py-4 px-6">Subject</th>
                <th className="py-4 px-6">Date Received</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]/60 font-light">
              {inquiries.map((msg: AdminContactMessage) => (
                <tr key={msg.id} className="hover:bg-[var(--bg)]/10 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-serif font-medium text-sm text-[var(--text)]">{msg.name}</span>
                      <span className="text-[10px] text-[var(--muted)] font-mono">{msg.email}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6 font-medium text-[var(--text)] truncate max-w-[150px]">{msg.subject}</td>
                  <td className="py-4 px-6 text-[var(--muted)]">
                    {new Date(msg.date).toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit"
                    })}
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-2.5">
                      <button
                        type="button"
                        onClick={() => setSelectedInquiry(msg)}
                        className="px-2.5 py-1.5 border border-[var(--border)] text-[var(--text)] hover:border-[var(--gold)] text-[9px] uppercase tracking-wider rounded-md transition-all cursor-pointer"
                      >
                        Read Message
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteInquiry(msg.id)}
                        className="px-2.5 py-1.5 border border-red-500/20 text-red-500 hover:bg-red-500/5 text-[9px] uppercase tracking-wider rounded-md transition-all cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
<AdminEmptyState
          icon={MessageSquare}
          title="No customer messages yet"
          description="Contact form submissions and customer messages will appear here in real time."
        />
      )}
    </div>
  );
}
