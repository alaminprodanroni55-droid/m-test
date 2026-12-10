// components/admin/order-invoice/InvoiceEditForm.tsx
//
// Inline editor for customer details and received advance amount.

"use client";

import type { InvoiceData } from "@/components/admin/order-invoice/useInvoiceData";

export const InvoiceEditForm = ({ data }: { data: InvoiceData }) => {
  const {
    editName,
    setEditName,
    editEmail,
    setEditEmail,
    editPhone,
    setEditPhone,
    editAddress,
    setEditAddress,
    editCity,
    setEditCity,
    editPostcode,
    setEditPostcode,
    editAdvance,
    setEditAdvance,
    currency,
    themeColor,
    headerTextColor,
    isSavingInvoice,
    handleSaveInvoiceEdits,
  } = data;

  return (
            <div 
              style={{ backgroundColor: `${themeColor}10`, borderColor: `${themeColor}40` }}
              className="p-4 border rounded-2xl space-y-3 text-left print:hidden no-print"
            >
              <span 
                style={{ color: themeColor }}
                className="text-[9px] uppercase tracking-wider font-bold block border-b pb-1"
              >
                ✏️ Edit Customer, Address &amp; Advance Details
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[8px] uppercase font-bold text-slate-600 mb-1">Customer Name</label>
                  <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-semibold focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[8px] uppercase font-bold text-slate-600 mb-1">Email Address</label>
                  <input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono focus:outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[8px] uppercase font-bold text-slate-600 mb-1">Contact Phone</label>
                  <input type="text" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-mono focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[8px] uppercase font-bold text-slate-600 mb-1">City Name</label>
                  <input type="text" value={editCity} onChange={(e) => setEditCity(e.target.value)} className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[8px] uppercase font-bold text-slate-600 mb-1">Street Address</label>
                  <input type="text" value={editAddress} onChange={(e) => setEditAddress(e.target.value)} className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[8px] uppercase font-bold text-slate-600 mb-1">Postcode</label>
                  <input type="text" value={editPostcode} onChange={(e) => setEditPostcode(e.target.value)} className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-mono focus:outline-none" />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <label style={{ color: themeColor }} className="block text-[8px] uppercase font-bold mb-1">
                  Advance Payment Received ({currency})
                </label>
                <input
                  type="number"
                  min={0}
                  value={editAdvance}
                  onChange={(e) => setEditAdvance(e.target.value ? Number(e.target.value) : "")}
                  placeholder="e.g. 50"
                  className="w-full bg-white border border-slate-400 rounded-lg px-3 py-2 text-xs font-mono font-bold focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={handleSaveInvoiceEdits}
                disabled={isSavingInvoice}
                style={{ backgroundColor: themeColor, color: headerTextColor }}
                className="w-full py-2.5 font-bold uppercase tracking-widest text-[9px] rounded-xl transition-colors cursor-pointer disabled:opacity-50 mt-2 hover:brightness-110"
              >
                {isSavingInvoice ? "Saving Changes..." : "✓ Save Invoice Changes & Advance"}
              </button>
            </div>
  );
};
