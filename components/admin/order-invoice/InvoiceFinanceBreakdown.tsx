// components/admin/order-invoice/InvoiceFinanceBreakdown.tsx
//
// Payment summary and authoritative financial breakdown matching the
// cart and checkout math.

"use client";

import type { InvoiceData } from "@/components/admin/order-invoice/useInvoiceData";

export const InvoiceFinanceBreakdown = ({ data }: { data: InvoiceData }) => {
  const {
    selectedOrderDetails,
    paymentMethodNameOnly,
    currency,
    themeColor,
    rawItemsSubtotal,
    offersBreakdown,
    couponCode,
    finalDiscount,
    derivedTaxRate,
    finalTax,
    finalShippingCost,
    grandOrderTotal,
    isStripePayment,
    currentAdvanceValue,
    netDueAmount,
  } = data;

  return (
    <>
          {/* Accurate Financial Breakdown matching Cart & Checkout */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start pt-1">
            <div className="sm:col-span-6 p-4 bg-slate-50 border border-slate-200 rounded-2xl text-left space-y-1">
              <span className="text-[8px] font-black uppercase tracking-widest text-slate-400 block mb-1">
                PAYMENT SUMMARY
              </span>
              <p className="text-[10px] text-slate-700 font-medium">
                Method: <strong className="text-slate-900">{paymentMethodNameOnly}</strong>
              </p>
              <p className="text-[10px] text-slate-700 font-medium">
                Payment Status: <strong className={isStripePayment || netDueAmount === 0 ? "text-emerald-600 font-bold" : "text-amber-600 font-bold"}>
                  {isStripePayment
                    ? "100% PREPAID (PAID IN FULL VIA STRIPE)"
                    : netDueAmount === 0
                    ? "100% PREPAID (PAID IN FULL)"
                    : "PENDING DUE / CASH ON DELIVERY"}
                </strong>
              </p>
              {currentAdvanceValue > 0 && (
                <p className="text-[10px] text-emerald-600 font-bold font-mono">
                  Advance Received: {currency}{currentAdvanceValue.toLocaleString()}
                </p>
              )}
            </div>

            <div className="sm:col-span-6 space-y-1.5 text-xs text-left font-sans">
              <div className="flex justify-between items-center text-slate-500 font-medium">
                <span>Subtotal (Gross)</span>
                <span className="font-mono font-bold text-slate-800">{currency}{rawItemsSubtotal.toLocaleString()}</span>
              </div>

              {/* Granular offer-by-offer savings breakdown matching Cart Drawer */}
              {offersBreakdown.bundleSavings > 0 && (
                <div className="flex justify-between items-center text-emerald-600 font-medium">
                  <span className="flex items-center gap-1 text-[10.5px]">
                    🏷️ Bundle Volume Savings
                  </span>
                  <span className="font-mono font-bold">
                    -{currency}{offersBreakdown.bundleSavings.toLocaleString()}
                  </span>
                </div>
              )}

              {offersBreakdown.stylingSavings > 0 && (
                <div className="flex justify-between items-center text-emerald-600 font-medium">
                  <span className="flex items-center gap-1 text-[10.5px]">
                    ✨ Complete Look Discount
                  </span>
                  <span className="font-mono font-bold">
                    -{currency}{offersBreakdown.stylingSavings.toLocaleString()}
                  </span>
                </div>
              )}

              {offersBreakdown.tier2Savings > 0 && (
                <div className="flex justify-between items-center text-emerald-600 font-medium">
                  <span className="flex items-center gap-1 text-[10.5px]">
                    🎉 Cart Milestone Reward ({offersBreakdown.tier2DiscountPct}% Off)
                  </span>
                  <span className="font-mono font-bold">
                    -{currency}{offersBreakdown.tier2Savings.toLocaleString()}
                  </span>
                </div>
              )}

              {offersBreakdown.couponSavings > 0 && (
                <div className="flex justify-between items-center text-emerald-600 font-medium">
                  <span className="flex items-center gap-1 text-[10.5px]">
                    🎟️ Promo Coupon {couponCode ? `(${couponCode})` : ""}
                  </span>
                  <span className="font-mono font-bold">
                    -{currency}{offersBreakdown.couponSavings.toLocaleString()}
                  </span>
                </div>
              )}

              {finalDiscount > 0 && (
                <div className="flex justify-between items-center text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md text-[10.5px] font-bold">
                  <span>TOTAL SAVINGS UNLOCKED:</span>
                  <span className="font-mono font-extrabold">
                    SAVE {currency}{finalDiscount.toLocaleString()}!
                  </span>
                </div>
              )}

              {/* Authoritative VAT / Tax Row with Fixed Historical Rate */}
              <div className="flex justify-between items-center text-slate-500 font-medium pt-1 border-t border-dashed border-slate-200">
                <span>VAT / Tax ({derivedTaxRate}%)</span>
                <span className="font-mono text-slate-800">+{currency}{finalTax.toLocaleString()}</span>
              </div>

              {/* Authoritative Delivery Charge Row */}
              <div className="flex justify-between items-center text-slate-500 font-medium">
                <span>Delivery Charge {selectedOrderDetails.city ? `(${selectedOrderDetails.city})` : ""}</span>
                {finalShippingCost === 0 ? (
                  <span className="text-emerald-600 font-bold uppercase text-[10px]">FREE</span>
                ) : (
                  <span className="font-mono text-slate-800">+{currency}{finalShippingCost.toLocaleString()}</span>
                )}
              </div>

              {/* Real Grand Total Header */}
              <div className="flex justify-between items-center pt-2 border-t-2 border-slate-900 text-sm font-extrabold text-slate-900">
                <span style={{ color: themeColor }} className="uppercase text-[11px] font-bold">
                  Order Grand Total:
                </span>
                <span style={{ color: themeColor }} className="font-mono text-lg font-black">
                  {currency}{grandOrderTotal.toLocaleString()}
                </span>
              </div>

              {/* Advance Paid Row */}
              {currentAdvanceValue > 0 && (
                <div className="flex justify-between items-center text-emerald-600 font-bold text-xs pt-1">
                  <span className="text-[10px] uppercase">Payment Received:</span>
                  <span className="font-mono">-{currency}{currentAdvanceValue.toLocaleString()}</span>
                </div>
              )}

              {/* Net Due / Balance Due */}
              <div className="flex justify-between items-center pt-2 border-t border-dashed border-slate-300 text-xs font-bold">
                <span className={netDueAmount === 0 ? "text-emerald-600 uppercase font-black tracking-wider text-[10px]" : "text-amber-700 uppercase font-bold tracking-wider text-[10px]"}>
                  {netDueAmount === 0 ? "✓ Status: 100% Prepaid" : "Net Balance Due (COD):"}
                </span>
                <span className={`font-mono text-base font-black ${netDueAmount === 0 ? "text-emerald-600" : "text-slate-900"}`}>
                  {netDueAmount === 0 ? "Paid in Full ($0 Due)" : `${currency}${netDueAmount.toLocaleString()}`}
                </span>
              </div>
            </div>
          </div>
    </>
  );
};
