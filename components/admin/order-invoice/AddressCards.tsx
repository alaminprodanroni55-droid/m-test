// components/admin/order-invoice/AddressCards.tsx
//
// Read-only billed-to / shipped-to cards shown when not editing.

"use client";

import type { InvoiceData } from "@/components/admin/order-invoice/useInvoiceData";

export const AddressCards = ({ data }: { data: InvoiceData }) => {
  const { selectedOrderDetails } = data;

  return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-left space-y-1">
                <span className="text-[8px] font-black uppercase tracking-widest text-slate-400 block mb-1">
                  BILLED TO
                </span>
                <h4 className="font-bold text-xs text-slate-800">{selectedOrderDetails.patronName}</h4>
                <p className="text-[10px] text-slate-600 font-mono">{selectedOrderDetails.phone || "N/A"}</p>
                <p className="text-[10px] text-slate-800 font-mono font-medium truncate">{selectedOrderDetails.email}</p>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-left space-y-1">
                <span className="text-[8px] font-black uppercase tracking-widest text-slate-400 block mb-1">
                  SHIPPED TO
                </span>
                <h4 className="font-bold text-xs text-slate-800">{selectedOrderDetails.patronName}</h4>
                <p className="text-[10px] text-slate-600 font-medium leading-relaxed">
                  {selectedOrderDetails.address || "Standard Delivery Address"}, {selectedOrderDetails.city || ""} {selectedOrderDetails.postcode ? `(${selectedOrderDetails.postcode})` : ""}
                </p>
              </div>
            </div>
  );
};
