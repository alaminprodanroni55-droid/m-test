// components/admin/order-invoice/ParcelSlipView.tsx
//
// Courier parcel slip document body.

"use client";

import type { InvoiceData } from "@/components/admin/order-invoice/useInvoiceData";
import { BarcodeSVG } from "@/components/admin/order-invoice/BarcodeSVG";

export const ParcelSlipView = ({ data }: { data: InvoiceData }) => {
  const {
    selectedOrderDetails,
    storeSettings,
    themeColor,
    headerTextColor,
    printDateOnly,
    currency,
    grandOrderTotal,
    netDueAmount,
    isStripePayment,
  } = data;

  return (
      <div className="space-y-4 bg-white text-slate-900 font-sans text-left p-2 sm:p-4 w-full">
        <div 
          style={{ backgroundColor: themeColor, color: headerTextColor }}
          className="font-black text-center py-2.5 text-xs uppercase tracking-widest rounded-xl shadow-sm"
        >
          STANDARD COURIER DELIVERY PARCEL SLIP
        </div>

        <div className="flex justify-between items-center border-b-2 border-dashed border-slate-300 pb-3">
          <div>
            {storeSettings?.storeLogoUrl ? (
              <img loading="lazy" decoding="async" src={storeSettings.storeLogoUrl} alt="Logo" className="h-8 w-auto object-contain" />
            ) : (
              <h2 style={{ color: themeColor }} className="font-serif text-xl font-black uppercase">
                {storeSettings?.storeName || "MAISON"}
              </h2>
            )}
          </div>
          <div className="flex flex-col items-end">
            <BarcodeSVG code={selectedOrderDetails.id} />
            <span className="text-[9px] font-mono text-slate-500 font-bold mt-0.5">#{selectedOrderDetails.id}</span>
          </div>
        </div>

        <div className="text-left text-xs space-y-0.5 pb-3 border-b border-slate-200">
          <span className="text-[8px] font-black uppercase text-slate-400 block tracking-wider">SENDER:</span>
          <h4 className="font-bold text-slate-800">{storeSettings?.storeName || "Maison Store"}</h4>
          <p className="text-[10px] text-slate-600">{storeSettings?.storeAddress || "123 Luxury Ave, New York, NY"}</p>
          <p className="text-[10px] text-slate-600 font-mono">Phone: {storeSettings?.contactPhone || "+1 (555) 019-2834"}</p>
        </div>

        <div className="p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-left space-y-2">
          <span style={{ color: themeColor }} className="text-[8px] font-black uppercase block tracking-wider">
            RECIPIENT (TO):
          </span>
          <h2 className="font-black text-2xl text-slate-900 uppercase tracking-tight">{selectedOrderDetails.patronName}</h2>
          <p className="text-xs text-slate-700 font-bold leading-relaxed">
            {selectedOrderDetails.address || "Standard Address"}, {selectedOrderDetails.city || ""} {selectedOrderDetails.postcode ? `(${selectedOrderDetails.postcode})` : ""}
          </p>
          {selectedOrderDetails.phone && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 border-2 border-slate-900 rounded-xl bg-white text-slate-900 font-mono text-sm font-black shadow-sm">
              📞 <span>{selectedOrderDetails.phone}</span>
            </div>
          )}
        </div>

        <div className="bg-slate-900 text-white p-4 rounded-2xl flex justify-between items-center shadow-md">
          <span className="text-[11px] font-black uppercase tracking-widest text-slate-300">
            {isStripePayment || netDueAmount === 0 ? "DELIVERY STATUS:" : "CASH TO COLLECT (COD):"}
          </span>
          <span 
            style={{ color: themeColor }}
            className="font-mono text-2xl font-black"
          >
            {isStripePayment || netDueAmount === 0 ? "100% PREPAID (0)" : `${currency} ${netDueAmount.toLocaleString()}`}
          </span>
        </div>

        <div className="flex justify-between items-center text-[10px] font-mono text-slate-600 border-b border-slate-200 pb-2">
          <span>Order ID: <strong className="text-slate-900">#{selectedOrderDetails.id}</strong></span>
          <span>Date: <strong className="text-slate-900">{printDateOnly}</strong></span>
          <span>Order Value: <strong className="text-slate-900">{currency}{grandOrderTotal.toLocaleString()}</strong></span>
        </div>
      </div>
  );
};
