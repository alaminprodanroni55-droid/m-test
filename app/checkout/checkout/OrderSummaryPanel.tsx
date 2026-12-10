// app/checkout/checkout/OrderSummaryPanel.tsx
// Sticky right column: delivery area select, cart lines + free gift,
// coupon form, wallet credits toggle and the live price breakdown.
"use client";

import React from "react";
import Image from "next/image";
import { Truck, Wallet, Lock } from "lucide-react";
import { SearchableRegionSelect } from "@/components/checkout/SearchableRegionSelect";
import { useCart } from "@/context/CartContext";
import { useTranslation } from "@/context/LanguageContext";
import { useCheckoutStore } from "@/stores/useCheckoutStore";
import type { CartItem, ShippingZone } from "@/types/ecommerce";
import type { FreeGiftItem } from "./types";

interface OrderSummaryPanelProps {
  shippingZones: ShippingZone[];
  currency: string;
  freeGiftItem: FreeGiftItem | null;
  pricingSummary: {
    originalGrossTotal: number;
    totalOfferSavings: number;
    taxCost: number;
    shippingCost: number;
    totalAmount: number;
    walletDeduction: number;
  };
  handleApplyCoupon: (e: React.FormEvent) => void;
  triggerHaptic: () => void;
}

export default function OrderSummaryPanel({ shippingZones, currency, freeGiftItem, pricingSummary, handleApplyCoupon, triggerHaptic }: OrderSummaryPanelProps) {
  const { t } = useTranslation();
  const { cart } = useCart();
  const {
    selectedRegionId, setSelectedRegionId, setCity,
    couponInput, setCouponInput,
    appliedDiscount, setAppliedDiscount, appliedCouponLabel, setAppliedCouponLabel,
    useWalletCredits, setUseWalletCredits,
    userWalletBalance,
  } = useCheckoutStore();

  const handleRemoveCoupon = () => {
    setAppliedDiscount(0);
    setAppliedCouponLabel("");
    setCouponInput("");
  };

  return (
          <div className="md:col-span-5 md:sticky md:top-24 flex flex-col gap-6 text-left order-1 md:order-2 font-sans select-none">
            <div className="bg-[var(--card-bg)] p-6 md:p-8 rounded-3xl border border-[var(--border)] shadow-sm">
              <h3 className="font-serif text-lg text-[var(--text)] font-semibold tracking-wide mb-4">
                {t("checkout.summary.title", "Order Summary")}
              </h3>

              <div className="space-y-1.5 mb-5 pb-4 border-b border-[var(--border)]/60 text-left">
                <label className="block text-[8.5px] uppercase tracking-wider text-[var(--gold)] font-bold flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Truck size={12} className="text-[var(--gold)]" />
                    <span>{t("checkout.summary.selectArea", "Select Delivery Area (Shipping & Tax)")}</span>
                  </span>
                  {selectedRegionId && (
                    <span className="text-[8px] text-green-600 font-mono font-bold">{t("checkout.summary.areaApplied", "✓ Area Applied")}</span>
                  )}
                </label>
                
                <SearchableRegionSelect
                  shippingZones={shippingZones}
                  selectedRegionId={selectedRegionId}
                  currency={currency}
                  placeholder={t("checkout.summary.regionPlaceholder", "-- Choose Your Delivery Area / City --")}
                  onSelectRegion={(zone) => {
                    triggerHaptic();
                    setSelectedRegionId(zone.id);
                    setCity(zone.regionName);
                  }}
                />
              </div>

              {/* Cart lines + unlocked free gift */}
              <div className="flex flex-col gap-4 max-h-56 overflow-y-auto pr-2 border-b border-[var(--border)] pb-5 mb-5 no-scrollbar">
                {cart.map((item: CartItem) => (
                  <div key={item.cartItemId} className="flex gap-4 items-center">
                    <div className="relative w-12 h-16 shrink-0 border border-[var(--border)] rounded-xl overflow-hidden bg-[var(--bg)]">
                      <Image src={item.image} alt={item.name} fill className="object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-serif text-xs text-[var(--text)] truncate font-semibold">{item.name}</h4>
                      <span className="text-[10px] text-[var(--gold)] block uppercase tracking-wider font-mono mt-0.5">
                        {item.color} {item.size ? `· ${item.size}` : ""}
                      </span>
                      <span className="text-[10px] text-[var(--muted)] block mt-0.5">{t("checkout.summary.qty", "Qty: {n}").replace("{n}", String(item.quantity))}</span>
                    </div>
                    {/* Show catalog base price so line sums equal Subtotal. */}
                    <div className="flex flex-col items-end shrink-0 font-mono text-right">
                      <span className="text-xs font-bold text-[var(--text)] font-serif">
                        {currency}{((item.originalPrice || item.price) * item.quantity).toLocaleString()}
                      </span>
                      {item.originalPrice && item.originalPrice > item.price && (
                        <span className="text-[8.5px] text-green-600 font-semibold font-sans">
                          {t("checkout.summary.afterSavings", "({amount} after savings)").replace("{amount}", `${currency}${(item.price * item.quantity).toLocaleString()}`)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}

                {freeGiftItem && (
                  <div className="flex gap-3.5 items-center p-2.5 rounded-2xl bg-green-500/10 border border-green-500/30 animate-fadein shadow-xs">
                    <div className="relative w-11 h-14 shrink-0 border border-green-500/40 rounded-xl overflow-hidden bg-black shadow-inner">
                      <Image src={freeGiftItem.image} alt={freeGiftItem.title} fill className="object-cover" />
                    </div>
                    <div className="flex-1 min-w-0 text-left">
                      <span className="text-[8px] uppercase font-black text-green-600 tracking-wider block">
                        {t("checkout.summary.freeGiftTitle", "🎁 Unlocked Free Gift")}
                      </span>
                      <h4 className="font-serif text-xs text-[var(--text)] truncate font-bold">
                        {freeGiftItem.title}
                      </h4>
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className="text-[9px] text-[var(--muted)] line-through font-mono">
                          {currency}{freeGiftItem.originalPrice.toLocaleString()}
                        </span>
                        <span className="text-[8.5px] font-bold text-green-600 font-mono uppercase">
                          {t("checkout.summary.freeGiftQty", "Qty: 1 (Free Reward)")}
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] font-black text-green-600 font-mono uppercase bg-green-500/20 px-2 py-1 rounded-lg border border-green-500/30 shrink-0">
                      {t("checkout.summary.free", "FREE")}
                    </span>
                  </div>
                )}
              </div>

              {/* Coupon form */}
              <div className="w-full border-b border-[var(--border)]/60 pb-5 mb-5">
                <form onSubmit={handleApplyCoupon}>
                  <div className="relative flex items-center w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl overflow-hidden focus-within:border-[var(--gold)] transition-colors">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder={t("checkout.summary.couponPlaceholder", "PROMO CODE")}
                      className="w-full h-11 bg-transparent px-3.5 text-xs text-[var(--text)] uppercase tracking-wider font-semibold focus:outline-none min-w-0"
                    />
                    <button
                      type="submit"
                      className="h-11 px-5 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] font-bold text-[9.5px] uppercase tracking-widest transition-colors shrink-0 cursor-pointer active:scale-95"
                    >
                      {t("checkout.summary.apply", "Apply")}
                    </button>
                  </div>
                </form>

                {appliedDiscount > 0 && (
                  <div className="flex items-center justify-between mt-2.5 px-1">
                    <span className="text-[9.5px] font-bold text-green-600 uppercase tracking-wider font-mono">
                      ✓ {t("checkout.summary.coupon", "Promo Coupon ({code})").replace("{code}", appliedCouponLabel)}
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-[9px] uppercase font-bold text-[var(--muted)] hover:text-red-500 tracking-wider transition-colors cursor-pointer"
                    >
                      {t("checkout.summary.removeCoupon", "✕ Remove")}
                    </button>
                  </div>
                )}
              </div>

              {/* Wallet credits — shown only when the patron has a balance. */}
              {userWalletBalance > 0 && (
                <div className="p-3.5 bg-[var(--gold)]/10 border border-[var(--gold)]/30 rounded-2xl mb-5 text-left font-sans animate-fadein">
                  <label className="flex items-center justify-between cursor-pointer select-none">
                    <div className="flex items-center gap-2">
                      <Wallet size={16} className="text-[var(--gold)]" />
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text)] block">
                          {t("checkout.wallet.title", "Apply Wallet Credits")}
                        </span>
                        <span className="text-[9px] text-[var(--muted)] font-mono">
                          {t("checkout.wallet.available", "Available: {amount}").replace("{amount}", `${currency}${userWalletBalance.toFixed(2)}`)}
                        </span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={useWalletCredits}
                      onChange={(e) => setUseWalletCredits(e.target.checked)}
                      className="accent-[var(--gold)] w-4 h-4 cursor-pointer"
                    />
                  </label>

                  {useWalletCredits && (
                    <div className="mt-2.5 pt-2 border-t border-[var(--gold)]/20 text-[9px] font-bold text-green-600 flex justify-between uppercase tracking-wider">
                      <span>{t("checkout.wallet.appliedSavings", "Applied Wallet Savings:")}</span>
                      <span>-{currency}{pricingSummary.walletDeduction.toFixed(2)}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Line-by-line breakdown */}
              {(() => {
                const selectedZone = shippingZones.find((z) => z.id === selectedRegionId);

                return (
                  <div className="flex flex-col gap-2.5 text-xs border-b border-[var(--border)] pb-5 mb-5 font-sans text-left space-y-0.5">
                    <div className="flex justify-between items-center text-[var(--muted)]">
                      <span>{t("checkout.summary.subtotal", "Subtotal")}</span>
                      <span className="font-mono">{currency}{pricingSummary.originalGrossTotal.toLocaleString()}</span>
                    </div>

                    {pricingSummary.totalOfferSavings > 0 && (
                      <div className="flex justify-between items-center text-green-600 font-bold">
                        <span>{t("checkout.summary.offerSavings", "Bundle & Tier Savings")}</span>
                        <span className="font-mono">-{currency}{pricingSummary.totalOfferSavings.toLocaleString()}</span>
                      </div>
                    )}

                    {appliedDiscount > 0 && (
                      <div className="flex justify-between items-center text-green-600 font-bold">
                        <span>{t("checkout.summary.coupon", "Promo Coupon ({code})").replace("{code}", appliedCouponLabel)}</span>
                        <span className="font-mono">-{currency}{appliedDiscount.toLocaleString()}</span>
                      </div>
                    )}

                    <div className="flex justify-between items-center text-[var(--muted)] pt-1 border-t border-dashed border-[var(--border)]/40 mt-1">
                      <span>{t("checkout.summary.vatTax", "VAT / Tax")} {selectedZone ? `(${selectedZone.taxRate}%)` : ""}</span>
                      {selectedRegionId ? (
                        <span className="font-mono font-bold text-[var(--text)]">+{currency}{pricingSummary.taxCost.toLocaleString()}</span>
                      ) : (
                        <span className="text-[10px] text-amber-500 font-mono">{t("checkout.summary.selectAreaHint", "Select area above")}</span>
                      )}
                    </div>

                    <div className="flex justify-between items-center text-[var(--muted)]">
                      <span>{t("checkout.summary.deliveryCharge", "Delivery Charge")} {selectedZone ? `(${selectedZone.regionName})` : ""}</span>
                      {!selectedRegionId ? (
                        <span className="text-amber-500 font-bold uppercase text-[9.5px]">{t("checkout.summary.selectAreaHint", "Select area above")}</span>
                      ) : pricingSummary.shippingCost === 0 ? (
                        <span className="text-green-600 font-bold uppercase text-[10px]">{t("checkout.summary.free", "FREE")}</span>
                      ) : (
                        <span className="font-mono font-bold text-[var(--text)]">+{currency}{pricingSummary.shippingCost.toLocaleString()}</span>
                      )}
                    </div>
                  </div>
                );
              })()}

              <div className="flex justify-between items-baseline">
                <span className="text-xs uppercase tracking-widest text-[var(--muted)] font-bold">{t("checkout.summary.totalPayable", "Total Payable")}</span>
                <span className="text-2xl font-bold text-[var(--text)] font-serif">
                  {currency}{pricingSummary.totalAmount.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 justify-center p-4 border border-[var(--border)] rounded-2xl text-[10px] tracking-wider text-[var(--muted)] uppercase bg-[var(--card-bg)]/40 shadow-sm">
              <Lock size={14} className="text-green-600" />
              <span>{t("checkout.summary.sslNote", "256-Bit Encrypted SSL Checkout")}</span>
            </div>
          </div>
  );
}
