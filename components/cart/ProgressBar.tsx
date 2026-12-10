// components/cart/ProgressBar.tsx
//
// Gamified cart progress bar toward free shipping, discount tiers and free gift.

"use client";

import type { FC } from "react";
import { useMemo } from "react";
import Image from "next/image";
import { Truck, Percent } from "lucide-react";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";


// ─── Progress Bar Component ────────────────────────────────────────────
// Displays the cart progress toward free shipping, discount tiers, and free gift.
// The progress bar is driven by the cart's gross total against configured thresholds.
interface CartProgressBarProps {
  grossTotal: number;
}

export const CartProgressBar: FC<CartProgressBarProps> = ({ grossTotal }) => {
  const { storeSettings, products } = useProducts();
  const currency = storeSettings?.currencySymbol || "$";
  const { t } = useTranslation();

  // Parse the progress bar configuration from store settings.
  const config = useMemo(() => {
    if (storeSettings?.cartProgressBarConfig) {
      try {
        const parsed = typeof storeSettings.cartProgressBarConfig === "string"
          ? JSON.parse(storeSettings.cartProgressBarConfig)
          : storeSettings.cartProgressBarConfig;

        // Clamp admin-entered values to sane positives so a misconfigured
        // tier can never unlock every reward or break the bar geometry.
        const clampTier = (raw: unknown, fallback: number) => {
          const n = Number(raw);
          return Number.isFinite(n) && n > 0 ? n : fallback;
        };

        return {
          tier1: clampTier(parsed.tier1, 150),
          tier2: clampTier(parsed.tier2, 300),
          tier2Discount: Math.min(100, Math.max(0, Number(parsed.tier2Discount) || 0)),
          tier3: clampTier(parsed.tier3, 500),
          giftProductId: parsed.giftProductId ? Number(parsed.giftProductId) : null,
        };
      } catch (error) {
        console.warn("[CartDrawer] Failed to parse cartProgressBarConfig:", error);
      }
    }
    return { tier1: 150, tier2: 300, tier2Discount: 10, tier3: 500, giftProductId: null };
  }, [storeSettings?.cartProgressBarConfig]);

  const tier1 = config.tier1;
  const tier2 = config.tier2;
  const tier3 = config.tier3;
  const tier2Discount = config.tier2Discount;

  // Fetch the gift product if a gift product ID is configured.
  const giftProduct = useMemo(() => {
    if (!config.giftProductId) return null;
    return products.find((p) => p.id === config.giftProductId) || null;
  }, [config.giftProductId, products]);

  const percentage = Math.min((grossTotal / tier3) * 100, 100);
  const tier1Pos = Math.min(Math.max((tier1 / tier3) * 100, 15), 85);
  const tier2Pos = Math.min(Math.max((tier2 / tier3) * 100, 25), 90);

  // Build the reward message based on the current gross total.
  let rewardMessage = "";
  if (grossTotal < tier1) {
    rewardMessage = t("cart.reward.freeShippingPrompt", "Add {amount} more for Free Worldwide Shipping").replace(
      "{amount}",
      `${currency}${(tier1 - grossTotal).toLocaleString()}`
    );
  } else if (grossTotal >= tier1 && grossTotal < tier2) {
    rewardMessage = t(
      "cart.reward.freeShippingUnlocked",
      "🎉 Free Shipping unlocked! Add {amount} more for {percent}% Off"
    )
      .replace("{amount}", `${currency}${(tier2 - grossTotal).toLocaleString()}`)
      .replace("{percent}", String(tier2Discount));
  } else if (grossTotal >= tier2 && grossTotal < tier3) {
    rewardMessage = t(
      "cart.reward.discountUnlocked",
      "🎉 {percent}% Discount unlocked! Add {amount} more for Free Gift {gift}"
    )
      .replace("{percent}", String(tier2Discount))
      .replace("{amount}", `${currency}${(tier3 - grossTotal).toLocaleString()}`)
      .replace("{gift}", giftProduct ? `(${giftProduct.title})` : "");
  } else {
    rewardMessage = t("cart.reward.allUnlocked", "🏆 All Unlocked! Free Gift: {gift} Included!").replace(
      "{gift}",
      giftProduct ? giftProduct.title : "Luxury Item"
    );
  }

  const isUnlocked = (val: number) => grossTotal >= val;

  return (
    <div className="p-4 bg-[var(--bg)] border border-[var(--border)] rounded-2xl mb-5 font-sans select-none animate-fadein text-left shadow-sm">
      <p className="text-[10px] uppercase tracking-wider text-[var(--gold)] font-bold mb-3.5 text-center leading-relaxed">
        {rewardMessage}
      </p>

      <div className="relative w-full h-2 bg-[var(--border)]/70 rounded-full mb-6 mt-2">
        <div
          style={{ width: `${percentage}%` }}
          className="absolute top-0 left-0 h-full bg-gradient-to-r from-[var(--gold)] to-amber-500 rounded-full transition-all duration-700 ease-out shadow-sm"
        />

        {/* Tier 1: Free Shipping milestone */}
        <div
          className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-500 shadow-md ${
            isUnlocked(tier1)
              ? "bg-green-500 border-green-500 text-white scale-110"
              : "bg-[var(--card-bg)] border-[var(--border)] text-[var(--muted)]"
          }`}
          style={{ left: `${tier1Pos}%` }}
          title={t("cart.tier.freeShipping", "Free Shipping")}
        >
          {isUnlocked(tier1) ? <span className="text-[9px] font-bold">✓</span> : <Truck size={10} />}
        </div>

        {/* Tier 2: Percentage discount milestone */}
        <div
          className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-500 shadow-md ${
            isUnlocked(tier2)
              ? "bg-green-500 border-green-500 text-white scale-110"
              : "bg-[var(--card-bg)] border-[var(--border)] text-[var(--muted)]"
          }`}
          style={{ left: `${tier2Pos}%` }}
          title={t("cart.tier.percentOff", "{percent}% Off").replace("{percent}", String(tier2Discount))}
        >
          {isUnlocked(tier2) ? <span className="text-[9px] font-bold">✓</span> : <Percent size={10} />}
        </div>

        {/* Tier 3: Free gift milestone */}
        <div
          className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-500 shadow-md ${
            isUnlocked(tier3)
              ? "bg-green-500 border-green-500 text-white scale-110 animate-bounce"
              : "bg-[var(--card-bg)] border-[var(--border)] text-[var(--muted)]"
          }`}
          style={{ left: "100%" }}
          title={t("cart.tier.freeGift", "Free Gift")}
        >
          {isUnlocked(tier3) ? <span className="text-[9px] font-bold">✓</span> : <span className="text-[10px]">🎁</span>}
        </div>
      </div>

      <div className="flex justify-between text-[8px] sm:text-[8.5px] text-[var(--muted)] uppercase tracking-wider font-semibold">
        <span className={isUnlocked(tier1) ? "text-green-600 font-bold" : ""}>
          {t("cart.tier.shippingCost", "{amount} Shipping").replace("{amount}", `${currency}${tier1.toLocaleString()}`)}
        </span>
        <span className={isUnlocked(tier2) ? "text-green-600 font-bold" : ""}>
          {t("cart.tier.amountPercent", "{amount} ({percent}%)").replace("{amount}", `${currency}${tier2.toLocaleString()}`).replace("{percent}", String(tier2Discount))}
        </span>
        <span className={isUnlocked(tier3) ? "text-green-600 font-bold" : ""}>
          {t("cart.tier.amountGift", "{amount} Free Gift").replace("{amount}", `${currency}${tier3.toLocaleString()}`)}
        </span>
      </div>

      {/* Display the unlocked gift product preview */}
      {isUnlocked(tier3) && giftProduct && (
        <div className="mt-3.5 p-3 bg-green-500/10 border border-green-500/30 rounded-2xl flex items-center gap-3 animate-fadein shadow-inner">
          <div className="relative w-9 h-11 rounded-xl overflow-hidden border border-green-500/40 bg-black shrink-0">
            <Image src={giftProduct.image} alt={giftProduct.title} fill className="object-cover" sizes="36px" />
          </div>
          <div className="text-left font-sans space-y-0.5 min-w-0">
            <span className="text-[7.5px] uppercase tracking-widest text-green-600 font-extrabold block">
              {t("cart.tier.giftUnlocked", "🎁 Free Gift Unlocked (Included in Checkout)")}
            </span>
            <h6 className="text-[10.5px] font-bold text-[var(--text)] truncate">{giftProduct.title}</h6>
          </div>
        </div>
      )}
    </div>
  );
};
