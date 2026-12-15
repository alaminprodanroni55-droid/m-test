// components/admin/InquiriesTab.tsx
// This client component renders the administrative interface for managing
// customer inquiries and support tickets. It displays a searchable table of
// all incoming contact messages with sender details, tracking status, and
// date received. Each row includes actions to read the full message (opens a
// detail modal) or delete the inquiry. The component receives data and
// handlers via props, making it fully controlled by the parent dashboard
// component.

"use client";

import { MessageSquare } from "lucide-react";
import { Search } from "lucide-react";
import React, { useMemo, useState } from "react";
import type { InquiriesTabProps, AdminContactMessage } from "@/types/admin";

import AdminEmptyState from "@/components/admin/AdminEmptyState";

const STATUS_FILTERS = ["All", "New", "Read", "Resolved"] as const;

// Status badge styles: New messages demand attention, Resolved ones are done.
const STATUS_BADGE_CLASS: Record<string, string> = {
  New: "bg-amber-500/10 text-amber-600 border-amber-500/40",
  Read: "bg-[var(--bg)] text-[var(--muted)] border-[var(--border)]",
  Resolved: "bg-green-500/10 text-green-600 border-green-500/40",
};

export default function InquiriesTab({
  handleDeleteInquiry,
  inquiries,
  isLoadingInquiries,
  setSelectedInquiry,
  markInquiryStatus,
}: InquiriesTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>("All");

  const filteredInquiries = useMemo(() => {
    return inquiries.filter((msg) => {
      const matchesStatus =
        statusFilter === "All" || (msg.status || "New") === statusFilter;

      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        msg.name.toLowerCase().includes(query) ||
        msg.email.toLowerCase().includes(query) ||
        msg.subject.toLowerCase().includes(query) ||
        msg.message.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [inquiries, statusFilter, searchQuery]);

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm animate-fadein text-left">
      <div className="p-6 border-b border-[var(--border)] flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <div>
          <h3 className="font-serif text-lg text-[var(--text)] font-normal">Customer Inquiry Registry</h3>
          <p className="text-xs text-[var(--muted)] mt-1">Read support tickets and correspond directly with VIP patrons.</p>
        </div>
        <span className="text-[10px] text-[var(--muted)] uppercase font-semibold">
          {filteredInquiries.length} of {inquiries.length} messages
        </span>
      </div>

      {/* Search and status filter bar */}
      <div className="p-4 bg-[var(--bg)]/30 border-b border-[var(--border)]/60 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-md">
          <input
            type="text"
            placeholder="Search messages by name, email, subject or body..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 pl-9 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
          />
          <Search size={13} className="absolute left-3 top-3 text-[var(--muted)]" />
        </div>
        <div className="flex items-center gap-1.5">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-2.5 py-1 rounded-lg text-[8.5px] font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                statusFilter === status
                  ? "bg-[var(--gold)] text-black border-[var(--gold)]"
                  : "bg-[var(--card-bg)] text-[var(--muted)] border-[var(--border)] hover:border-[var(--gold)]"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {isLoadingInquiries ? (
        <div className="py-20 text-center text-xs text-[var(--gold)] font-bold uppercase tracking-widest animate-pulse">
          Atelier is retrieving messages...
        </div>
      ) : filteredInquiries.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--gold)] uppercase tracking-widest font-semibold bg-[var(--bg)]/30">
                <th className="py-4 px-6">Sender Info</th>
                <th className="py-4 px-6">Subject</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6">Date Received</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]/60 font-light">
              {filteredInquiries.map((msg: AdminContactMessage) => {
                const status = msg.status || "New";
                return (
                  <tr key={msg.id} className="hover:bg-[var(--bg)]/10 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-serif font-medium text-sm text-[var(--text)]">{msg.name}</span>
                        <span className="text-[10px] text-[var(--muted)] font-mono">{msg.email}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 font-medium text-[var(--text)] truncate max-w-[150px]">{msg.subject}</td>
                    <td className="py-4 px-6">
                      <span
                        className={`inline-block text-[8px] uppercase font-bold tracking-wider px-2 py-0.5 rounded border ${
                          STATUS_BADGE_CLASS[status] || STATUS_BADGE_CLASS.Read
                        }`}
                      >
                        {status}
                      </span>
                    </td>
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
                        {status !== "Resolved" && markInquiryStatus && (
                          <button
                            type="button"
                            onClick={() => markInquiryStatus(msg.id, "Resolved")}
                            className="px-2.5 py-1.5 border border-green-500/30 text-green-600 hover:bg-green-500/5 text-[9px] uppercase tracking-wider rounded-md transition-all cursor-pointer"
                          >
                            Resolve
                          </button>
                        )}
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
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <AdminEmptyState
          icon={MessageSquare}
          title={searchQuery || statusFilter !== "All" ? "No messages match your filters" : "No customer messages yet"}
          description={
            searchQuery || statusFilter !== "All"
              ? "No messages found for your search or status filter. Try different criteria."
              : "Contact form submissions and customer messages will appear here in real time."
          }
          actionLabel={searchQuery || statusFilter !== "All" ? "Clear Filters" : undefined}
          onAction={
            searchQuery || statusFilter !== "All"
              ? () => {
                  setSearchQuery("");
                  setStatusFilter("All");
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
