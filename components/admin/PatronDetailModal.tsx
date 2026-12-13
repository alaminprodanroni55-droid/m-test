// components/admin/PatronDetailModal.tsx
// This modal component displays detailed information about a specific patron
// (customer) when selected from the admin patron list. It shows the patron's
// name, email, wallet balance, account status, join date, and a unique ID.
// The modal is controlled by a parent component and is closed by clicking
// the backdrop, the close button, or the "Close Dossier" button.

"use client";

import type { PatronDetailModalProps } from "@/types/admin";
import { useProducts } from "@/context/ProductsContext";

export default function PatronDetailModal({ selectedPatron, setSelectedPatron }: PatronDetailModalProps) {
  const { storeSettings } = useProducts();
  const currency = storeSettings?.currencySymbol || "$";

  // If no patron is selected, render nothing.
  if (!selectedPatron) return null;

  return (
    <>
      {/* Backdrop overlay: clicking it closes the modal */}
      <div onClick={() => setSelectedPatron(null)} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[300] animate-fadein" />
      
      {/* Modal container */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[95%] max-w-md bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl p-6 shadow-2xl z-[350] animate-fadein text-left font-sans">
        {/* Modal header with title and close button */}
        <div className="flex justify-between items-center mb-5 pb-3 border-b border-[var(--border)]">
          <h3 className="font-serif text-lg font-medium text-[var(--text)]">Patron Dossier</h3>
          <button type="button" onClick={() => setSelectedPatron(null)} className="text-[var(--muted)] hover:text-white cursor-pointer">✕</button>
        </div>
        
        <div className="space-y-4 text-xs">
          {/* Patron avatar and name/ID section */}
          <div className="flex items-center gap-4 bg-[var(--bg)]/50 p-4 rounded-xl border border-[var(--border)]/45">
            <div className="w-12 h-12 rounded-full border border-[var(--border)] bg-[var(--bg)] flex items-center justify-center font-serif text-lg text-[var(--gold)] font-bold select-none">
              {selectedPatron.name ? selectedPatron.name.slice(0, 2).toUpperCase() : "PA"}
            </div>
            <div>
              <h4 className="font-serif text-base font-semibold text-[var(--text)]">{selectedPatron.name}</h4>
              <p className="text-[10px] text-[var(--muted)] font-mono">{selectedPatron.id}</p>
            </div>
          </div>

          {/* Email and wallet balance */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[var(--bg)]/35 p-3 rounded-lg border border-[var(--border)]/40">
              <span className="text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold block mb-1">Email Address</span>
              <span className="text-[11px] font-semibold text-[var(--text)] truncate block">{selectedPatron.email}</span>
            </div>
            <div className="bg-[var(--bg)]/35 p-3 rounded-lg border border-[var(--border)]/40">
              <span className="text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold block mb-1">Wallet Credit</span>
              <span className="text-[11px] font-semibold text-[var(--gold)] font-serif">{currency}{Number(selectedPatron.balance || 0).toFixed(2)}</span>
            </div>
          </div>

          {/* VIP status and join date */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[var(--bg)]/35 p-3 rounded-lg border border-[var(--border)]/40">
              <span className="text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold block mb-1">VIP Status</span>
              <span className={`text-[10px] font-bold uppercase tracking-wider ${selectedPatron.status === "Active" ? "text-green-600" : "text-red-500 animate-pulse"}`}>{selectedPatron.status}</span>
            </div>
            <div className="bg-[var(--bg)]/35 p-3 rounded-lg border border-[var(--border)]/40">
              <span className="text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold block mb-1">Joined Date</span>
              <span className="text-[11px] font-semibold text-[var(--text)]">{selectedPatron.joinedDate}</span>
            </div>
          </div>
        </div>
        
        {/* Close button */}
        <button 
          type="button"
          onClick={() => setSelectedPatron(null)}
          className="w-full mt-6 py-3 bg-[var(--gold)] text-black font-semibold uppercase tracking-widest text-[10px] rounded-xl hover:bg-white transition-colors cursor-pointer"
        >
          Close Dossier
        </button>
      </div>
    </>
  );
}
