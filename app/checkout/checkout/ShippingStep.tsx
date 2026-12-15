// app/checkout/checkout/ShippingStep.tsx
// Step 2 card: recipient name, street, delivery region and postcode.
"use client";

import React from "react";
import { SearchableRegionSelect } from "@/components/checkout/SearchableRegionSelect";
import { useTranslation } from "@/context/LanguageContext";
import { useCheckoutStore } from "@/stores/useCheckoutStore";
import { inputClass, labelClass } from "./formStyles";
import type { ShippingZone } from "@/types/ecommerce";

interface ShippingStepProps {
  shippingZones: ShippingZone[];
  currency: string;
  handleNextStep: (current: 1 | 2) => void;
  handleStepHeader: (target: 1 | 2 | 3) => void;
}

export default function ShippingStep({ shippingZones, currency, handleNextStep, handleStepHeader }: ShippingStepProps) {
  const { t } = useTranslation();
  const {
    step, setStep,
    name, setName, address, setAddress, city, setCity, postcode, setPostcode,
    selectedRegionId, setSelectedRegionId,
  } = useCheckoutStore();

  return (
            <div className={`bg-[var(--card-bg)] p-6 md:p-8 rounded-3xl border transition-all duration-300 mt-2 ${
              step === 2 ? "border-[var(--gold)]/60 shadow-md" : "border-[var(--border)] opacity-80"
            }`}>
              <button onClick={() => handleStepHeader(2)} type="button" className="w-full flex justify-between items-center text-left focus:outline-none cursor-pointer">
                <div className="space-y-0.5">
                  <h3 className="font-serif text-sm md:text-base text-[var(--text)] font-semibold flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${step >= 2 ? "bg-[var(--gold)]" : "bg-[var(--border)]"}`} />
                    {t("checkout.step2.title", "2. Shipping Destination")}
                  </h3>
                  {step > 2 && address && (
                    <span className="text-[10px] text-[var(--gold)] font-mono block pl-4 truncate max-w-xs">
                      ✓ {name} · {address}, {city}
                    </span>
                  )}
                </div>
                {step > 2 && (
                  <span className="text-[9px] uppercase font-bold text-[var(--gold)] hover:underline">
                    {t("checkout.edit", "Edit ➔")}
                  </span>
                )}
              </button>

              {step === 2 && (
                <div className="flex flex-col gap-4 mt-6 animate-fadein">
                  <div>
                    <label className={labelClass}>{t("checkout.labels.fullName", "Recipient Full Name")}</label>
                    <input 
                      type="text" 
                      required 
                      value={name} 
                      onChange={(e) => setName(e.target.value)} 
                      placeholder="John Doe" 
                      className={inputClass} 
                    />
                  </div>
                  <div>
                    <label className={labelClass}>{t("checkout.labels.street", "Street Address")}</label>
                    <input 
                      type="text" 
                      required 
                      value={address} 
                      onChange={(e) => setAddress(e.target.value)} 
                      placeholder="123 Luxury Ave, Suite 10" 
                      className={inputClass} 
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className={labelClass}>{t("checkout.labels.region", "Select Delivery Region")}</label>
                      <SearchableRegionSelect
                        shippingZones={shippingZones}
                        selectedRegionId={selectedRegionId}
                        currency={currency}
                        onSelectRegion={(zone) => {
                          setSelectedRegionId(zone.id);
                          setCity(zone.regionName);
                        }}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>{t("checkout.labels.postcode", "Postcode / Zip")}</label>
                      <input 
                        type="text" 
                        required 
                        value={postcode} 
                        onChange={(e) => setPostcode(e.target.value)} 
                        placeholder="10001" 
                        className={inputClass} 
                      />
                    </div>
                  </div>

                  <div className="flex justify-between items-center mt-4 pt-2 border-t border-[var(--border)]/40">
                    <button 
                      type="button" 
                      onClick={() => setStep(1)} 
                      className="text-[9px] uppercase tracking-widest font-bold text-[var(--muted)] hover:text-[var(--text)]"
                    >
                      {t("checkout.buttons.backToDetails", "← Back to Details")}
                    </button>
                    <button 
                      type="button" 
                      onClick={() => handleNextStep(2)} 
                      className="py-3.5 bg-[var(--gold)] text-black hover:bg-white font-sans text-[10px] font-bold tracking-widest uppercase rounded-xl w-full sm:w-fit px-8 cursor-pointer shadow-md transition-all active:scale-95"
                    >
                      {t("checkout.buttons.continuePayment", "Continue to Payment ➔")}
                    </button>
                  </div>
                </div>
              )}
            </div>
  );
}
