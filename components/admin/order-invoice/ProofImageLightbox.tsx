// components/admin/order-invoice/ProofImageLightbox.tsx
//
// Fullscreen in-app preview of the uploaded payment proof screenshot.

"use client";

import { createPortal } from "react-dom";
import type { InvoiceData } from "@/components/admin/order-invoice/useInvoiceData";

export const ProofImageLightbox = ({ data }: { data: InvoiceData }) => {
  const { proofImageModalUrl, setProofImageModalUrl } = data;

  if (!proofImageModalUrl || typeof document === "undefined") return null;

  return createPortal(
        <div
          onClick={() => setProofImageModalUrl(null)}
          className="fixed inset-0 bg-black/90 backdrop-blur-md z-[99999] flex items-center justify-center p-4 animate-fadein select-none print:hidden no-print"
        >
          <button
            type="button"
            onClick={() => setProofImageModalUrl(null)}
            className="absolute top-4 right-4 text-white hover:text-amber-400 bg-black/60 border border-white/20 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer z-50 font-bold transition-all"
            aria-label="Close Lightbox"
          >
            ✕
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl max-h-[85vh] w-full bg-slate-900 border border-slate-700 rounded-2xl p-4 shadow-2xl flex flex-col items-center gap-3 text-center"
          >
            <div className="flex justify-between items-center w-full border-b border-slate-700 pb-2.5 px-1">
              <span className="text-[10px] uppercase font-mono font-bold text-amber-400 tracking-wider">
                🔍 Payment Proof Inspection
              </span>
              <a
                href={proofImageModalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[9px] uppercase font-bold text-slate-300 hover:text-amber-400 underline"
              >
                Open Original ↗
              </a>
            </div>

            <div className="relative aspect-auto max-h-[65vh] w-full overflow-hidden rounded-xl border border-slate-800 bg-black flex items-center justify-center">
              <img loading="lazy" decoding="async"
                src={proofImageModalUrl}
                alt="Payment Proof Screenshot"
                className="max-h-[65vh] w-auto max-w-full object-contain rounded-lg"
              />
            </div>

            <button
              type="button"
              onClick={() => setProofImageModalUrl(null)}
              className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold uppercase tracking-widest text-[9px] rounded-xl transition-all cursor-pointer"
            >
              Done Reviewing
            </button>
          </div>
        </div>,
      document.body
    );
};
