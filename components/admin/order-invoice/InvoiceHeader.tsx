// components/admin/order-invoice/InvoiceHeader.tsx
//
// Invoice masthead: store identity, document number, date and edit toggle.

"use client";

import type { InvoiceData } from "@/components/admin/order-invoice/useInvoiceData";

export const InvoiceHeader = ({ data, isForPrint = false }: { data: InvoiceData; isForPrint?: boolean }) => {
  const {
    selectedOrderDetails,
    setSelectedOrderDetails,
    storeSettings,
    themeColor,
    printDateOnly,
    modalDateTime,
    isEditingInvoice,
    setIsEditingInvoice,
  } = data;

  return (
        <div 
          style={{ borderColor: themeColor }}
          className="flex justify-between items-start pb-3 mb-2 border-b-2 gap-2"
        >
          <div className="text-left space-y-0.5 min-w-0 flex-1">
            {storeSettings?.storeLogoUrl ? (
              <div className="relative h-8 sm:h-10 w-32 sm:w-40 mb-1">
                <img loading="lazy" decoding="async"
                  src={storeSettings.storeLogoUrl}
                  alt={storeSettings?.storeName || "Maison"}
                  className="h-full w-auto object-contain"
                />
              </div>
            ) : (
              <h2 
                style={{ color: themeColor }}
                className="font-serif text-lg sm:text-2xl font-black tracking-wider uppercase truncate"
              >
                {storeSettings?.storeName || "MAISON"}
              </h2>
            )}
            <p className="text-[9px] sm:text-[10px] text-slate-600 font-medium leading-tight truncate">
              {storeSettings?.storeAddress || "123 Luxury Ave, New York, NY 10001"}
            </p>
            <p className="text-[8px] sm:text-[9px] text-slate-500 font-mono truncate">
              📞 {storeSettings?.contactPhone || "+1 (555) 019-2834"}
            </p>
          </div>

          <div className="text-right space-y-0.5 shrink-0">
            <h1 className="font-serif text-lg sm:text-2xl md:text-3xl font-black text-slate-300 tracking-widest uppercase leading-none">
              INVOICE
            </h1>
            <p className="text-[9.5px] sm:text-xs font-bold text-slate-800 font-mono mt-0.5">
              No: <span style={{ color: themeColor }}>#{selectedOrderDetails.id}</span>
            </p>

            {isForPrint ? (
              <p className="text-[9px] sm:text-[10px] text-slate-600 font-mono">
                Date: <strong className="text-slate-800">{printDateOnly}</strong>
              </p>
            ) : (
              <div className="flex flex-col items-end gap-0.5 pt-0.5">
                <p className="text-[9px] sm:text-[10px] text-slate-600 font-mono">
                  Date: <strong className="text-slate-800">{modalDateTime.date}</strong>
                </p>
                {modalDateTime.time && (
                  <span className="text-[8px] sm:text-[8.5px] font-mono text-amber-800 bg-amber-100/80 px-1.5 py-0.2 rounded font-bold">
                    ⏰ {modalDateTime.time}
                  </span>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-1 pt-1.5 print:hidden no-print">
              <button
                type="button"
                onClick={() => setIsEditingInvoice(!isEditingInvoice)}
                className={`px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md text-[8px] sm:text-[9px] uppercase font-bold tracking-wider border cursor-pointer transition-all ${
                  isEditingInvoice
                    ? "bg-amber-500 text-black border-amber-500 shadow-md"
                    : "bg-slate-100 text-slate-700 border-slate-300 hover:border-slate-800"
                }`}
              >
                {isEditingInvoice ? "Cancel" : "✏️ Edit Info"}
              </button>
              <button type="button" onClick={() => setSelectedOrderDetails(null)} className="text-slate-400 hover:text-slate-800 cursor-pointer p-0.5">✕</button>
            </div>
          </div>
        </div>
  );
};
