// components/admin/OrderInvoiceModal.tsx
// Order invoice and courier parcel slip modal — thin shell owning the
// document-type toggle, print handling and portals; document composition
// lives in components/admin/order-invoice/.

"use client";

import { createPortal } from "react-dom";
import type { OrderInvoiceModalProps } from "@/types/admin";
import { useInvoiceData } from "@/components/admin/order-invoice/useInvoiceData";
import { ParcelSlipView } from "@/components/admin/order-invoice/ParcelSlipView";
import { InvoiceView } from "@/components/admin/order-invoice/InvoiceView";
import { ProofImageLightbox } from "@/components/admin/order-invoice/ProofImageLightbox";

export default function OrderInvoiceModal(props: OrderInvoiceModalProps) {
  const data = useInvoiceData(props);

  const {
    docType,
    setDocType,
    themeColor,
    headerTextColor,
    handlePrintInvoice,
    setSelectedOrderDetails,
  } = data;

  const documentBody = (isForPrint: boolean) =>
    data.docType === "parcel_slip"
      ? <ParcelSlipView data={data} />
      : <InvoiceView data={data} isForPrint={isForPrint} />;

  return (
    <>
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 6mm 10mm;
          }

          *, ::before, ::after {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          html, body {
            background-color: #ffffff !important;
            background: #ffffff !important;
            color: #111111 !important;
            margin: 0 !important;
            padding: 0 !important;
            height: auto !important;
            min-height: 100% !important;
            overflow: visible !important;
          }

          body > *:not(#printable-invoice-content) {
            display: none !important;
          }

          #printable-invoice-content {
            display: block !important;
            visibility: visible !important;
            position: relative !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 auto !important;
            padding: 0 !important;
            box-sizing: border-box !important;
            background-color: #ffffff !important;
          }

          .no-print,
          .print\\:hidden {
            display: none !important;
            visibility: hidden !important;
          }
        }
      `}</style>

      <div onClick={() => data.setSelectedOrderDetails(null)} className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[300] animate-fadein print:hidden no-print" />

      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[96%] max-w-2xl max-h-[92vh] overflow-y-auto no-scrollbar bg-white text-slate-900 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 md:p-8 shadow-2xl z-[350] animate-fadein text-left font-sans select-none print:hidden no-print">
        <div className="flex items-center justify-between bg-slate-100 p-1.5 rounded-2xl mb-4 print:hidden no-print">
          <button
            type="button"
            onClick={() => setDocType("invoice")}
            style={{
              backgroundColor: docType === "invoice" ? themeColor : "transparent",
              color: docType === "invoice" ? headerTextColor : "#475569",
            }}
            className="flex-1 py-1.5 sm:py-2 text-center text-[10px] sm:text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer"
          >
            📄 Customer Invoice
          </button>
          <button
            type="button"
            onClick={() => setDocType("parcel_slip")}
            style={{
              backgroundColor: docType === "parcel_slip" ? themeColor : "transparent",
              color: docType === "parcel_slip" ? headerTextColor : "#475569",
            }}
            className="flex-1 py-1.5 sm:py-2 text-center text-[10px] sm:text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer"
          >
            📦 Courier Parcel Slip
          </button>
        </div>

        {documentBody(false)}

        <div className="grid grid-cols-2 gap-3 mt-6 print:hidden no-print">
          <button
            type="button"
            onClick={handlePrintInvoice}
            style={{ backgroundColor: themeColor, color: headerTextColor }}
            className="py-3 font-bold uppercase tracking-widest text-[9px] rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-lg active:scale-95 hover:brightness-110"
          >
            🖨️ Download PDF / Print {docType === "parcel_slip" ? "Parcel Slip" : "Invoice"}
          </button>

          <button
            type="button"
            onClick={() => setSelectedOrderDetails(null)}
            className="py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold uppercase tracking-widest text-[9px] rounded-xl transition-colors cursor-pointer"
          >
            Close Document Dossier
          </button>
        </div>
      </div>

      {data.proofImageModalUrl && <ProofImageLightbox data={data} />}

      {typeof document !== "undefined" && createPortal(
        <div id="printable-invoice-content" className="hidden print:block font-sans text-left">
          {documentBody(true)}
        </div>,
        document.body
      )}
    </>
  );
}
