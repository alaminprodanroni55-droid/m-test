// components/admin/order-invoice/PaymentVerificationBox.tsx
//
// On-screen payment verification dossier (hidden on print).

"use client";

import type { InvoiceData } from "@/components/admin/order-invoice/useInvoiceData";

export const PaymentVerificationBox = ({ data }: { data: InvoiceData }) => {
  const {
    senderInfo,
    trxInfo,
    bankInfo,
    refInfo,
    proofUrl,
    advancePaid,
    currency,
    setProofImageModalUrl,
  } = data;

  return (
    <>
        {(senderInfo || trxInfo || bankInfo || refInfo || proofUrl) && (
          <div className="p-3 sm:p-3.5 bg-amber-50 border border-amber-300 rounded-xl sm:rounded-2xl space-y-2 text-left print:hidden no-print my-3 font-sans shadow-sm w-full min-w-0">
            <div className="flex items-center justify-between border-b border-amber-200 pb-1.5 gap-2">
              <span className="text-[8.5px] sm:text-[9px] font-extrabold uppercase tracking-wider text-amber-800 flex items-center gap-1">
                🔍 Payment Verification Dossier
              </span>
              <span className="text-[7.5px] bg-amber-200/80 text-amber-900 font-bold px-2 py-0.5 rounded-full uppercase shrink-0">
                Hidden on Print
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
              {senderInfo && (
                <div className="min-w-0">
                  <span className="text-[7.5px] uppercase text-slate-500 font-sans block font-semibold">Sender Account / Phone:</span>
                  <strong className="text-slate-900 font-bold text-[11px] truncate block">{senderInfo}</strong>
                </div>
              )}

              {(trxInfo || refInfo) && (
                <div className="min-w-0">
                  <span className="text-[7.5px] uppercase text-slate-500 font-sans block font-semibold">TrxID / Reference:</span>
                  <strong className="text-amber-700 font-bold text-[11px] truncate block">{trxInfo || refInfo}</strong>
                </div>
              )}

              {bankInfo && (
                <div className="min-w-0">
                  <span className="text-[7.5px] uppercase text-slate-500 font-sans block font-semibold">Bank Name:</span>
                  <strong className="text-slate-900 font-bold text-[11px] truncate block">{bankInfo}</strong>
                </div>
              )}

              {advancePaid > 0 && (
                <div className="min-w-0">
                  <span className="text-[7.5px] uppercase text-slate-500 font-sans block font-semibold">Advance Amount Paid:</span>
                  <strong className="text-emerald-600 font-bold text-[11px] block">{currency}{advancePaid.toLocaleString()}</strong>
                </div>
              )}
            </div>

            {proofUrl && (
              <div className="pt-2 border-t border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <span className="text-[8.5px] font-bold text-slate-700 font-sans">Payment Proof Screenshot:</span>
                <button
                  type="button"
                  onClick={() => setProofImageModalUrl(proofUrl)}
                  className="w-full sm:w-auto px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-[8.5px] uppercase tracking-wider rounded-lg transition-all shadow-sm shrink-0 cursor-pointer active:scale-95 text-center"
                >
                  🖼️ View Proof Image (In-App)
                </button>
              </div>
            )}
          </div>
        )}
    </>
  );
};
