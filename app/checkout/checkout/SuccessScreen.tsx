// app/checkout/checkout/SuccessScreen.tsx
// Full-screen order confirmation. Reused for on-page orders and for
// customers returning from Stripe via the success redirect.
"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle, MessageCircle, PackageCheck } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";
import type { PlacedOrderSummary } from "./types";

interface SuccessScreenProps {
  confirmedOrder: PlacedOrderSummary | null;
  whatsappNumber: string;
  cardlessWaUrl: string;
  showAccountLink?: boolean;
}

export default function SuccessScreen({ confirmedOrder, whatsappNumber, cardlessWaUrl, showAccountLink = true }: SuccessScreenProps) {
  const { t } = useTranslation();
  const isCardless = confirmedOrder?.isCardlessEmi ?? false;

  return (
      <div className="min-h-screen bg-[var(--bg)] pt-28 pb-16 flex flex-col items-center justify-center px-4 text-center font-sans select-none animate-fadein">
        <div className="w-16 h-16 rounded-full bg-green-500/10 border-2 border-green-500 flex items-center justify-center text-green-500 mb-6 animate-bounce">
          <CheckCircle size={36} />
        </div>
        <h2 className="font-serif text-3xl text-[var(--text)] font-normal tracking-wide">
          {isCardless ? t("checkout.success.titleCardless", "Cardless Installment Order Registered!") : t("checkout.success.title", "Order Successfully Confirmed!")}
        </h2>
        <p className="text-xs text-[var(--muted)] mt-2 max-w-md leading-relaxed font-light">
          {confirmedOrder ? (
            <>
              {t("checkout.success.thanksOrderGreeting", "Thank you, {name}.").split("{name}")[0]}
              <strong>{confirmedOrder.customerName}</strong>
              {t("checkout.success.thanksOrderGreeting", "Thank you, {name}.").split("{name}")[1]}{" "}
              {t("checkout.success.thanksOrderBody", "Your order #{orderId} has been registered. An official receipt has been dispatched to {email}.")
                .replace("{orderId}", confirmedOrder.orderId)
                .replace("{email}", confirmedOrder.customerEmail)}
            </>
          ) : (
            <>
              {t("checkout.success.thanksStripe", "Thank you for your purchase. Your payment was securely settled via 256-bit SSL encryption. An official invoice receipt has been dispatched to your email.")}
            </>
          )}
        </p>

        {isCardless && whatsappNumber && cardlessWaUrl && (
          <div className="mt-6 p-5 bg-green-500/10 border border-green-500/30 rounded-3xl max-w-md w-full space-y-3 text-left animate-fadein shadow-lg">
            <div className="flex items-center gap-2">
              <MessageCircle size={18} className="text-green-600" />
              <span className="text-[9.5px] uppercase font-bold text-green-600 tracking-wider block">
                {t("checkout.success.cardlessTitle", "Cardless Installment Verification:")}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text)] font-light leading-relaxed">
              {t("checkout.success.cardlessDesc", "To activate your split payment plan, please send your order details & NID snapshot to our official WhatsApp.")}
            </p>
            <a
              href={cardlessWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 bg-green-600 hover:bg-green-700 text-white font-bold text-[10px] uppercase tracking-widest rounded-2xl transition-all flex items-center justify-center gap-2 shadow-md active:scale-95 text-center"
            >
              <MessageCircle size={15} /> {t("checkout.success.cardlessCta", "Send Plan Details to WhatsApp ➔")}
            </a>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center gap-3 mt-8">
          {showAccountLink && (
            <Link
              href="/account"
              className="px-8 py-3.5 bg-[var(--gold)] text-black text-xs font-bold tracking-widest uppercase rounded-xl hover:bg-white transition-all shadow-md flex items-center gap-2"
            >
              <PackageCheck size={14} /> {t("checkout.success.viewAccount", "View in My Account")}
            </Link>
          )}
          <Link 
            href="/shop" 
            className="px-8 py-3.5 border border-[var(--border)] hover:border-[var(--gold)] text-[var(--text)] text-xs font-bold tracking-widest uppercase rounded-xl transition-all hover:bg-[var(--card-bg)]"
          >
            {t("checkout.success.continueShopping", "Continue Shopping")}
          </Link>
        </div>
      </div>
  );
}
