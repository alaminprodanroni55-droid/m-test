// components/admin/NewsletterConfigTab.tsx
// This component provides an administrative interface for configuring the
// newsletter section on the homepage. It allows admins to set the title,
// subtitle, description, and call-to-action button text. Additionally, it
// enables the selection of a specific coupon code that is automatically
// granted to users who subscribe via the newsletter form.

"use client";

import React, { useState } from "react";
import { Globe } from "lucide-react";
import type { NewsletterConfigTabProps, AdminCoupon as Coupon } from "@/types/admin";
import NewsletterTranslationsPanel from "./NewsletterTranslationsPanel";

export default function NewsletterConfigTab({
  handleSaveStoreSettings,
  isSavingSettings,
  newsletterCouponCode,
  newsletterCtaText,
  newsletterDesc,
  newsletterSubtitle,
  newsletterTitle,
  setNewsletterCouponCode,
  setNewsletterCtaText,
  setNewsletterDesc,
  setNewsletterSubtitle,
  setNewsletterTitle,
  coupons,
}: NewsletterConfigTabProps) {
  const [translationsOpen, setTranslationsOpen] = useState(false);

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-sm text-left animate-fadein font-sans space-y-4">
      <div className="border-b border-[var(--border)]/40 pb-3">
        <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5">
          Homepage Newsletter Configurator
        </span>
        <h3 className="font-serif text-lg text-[var(--text)] font-semibold">
          VIP Circle Newsletter &amp; Assigned Voucher
        </h3>
        <p className="text-xs text-[var(--muted)] font-light mt-1">
          Configure the newsletter title, subtitle, description, and select which
          coupon code is granted to customers upon subscription.
        </p>
      </div>

      <form onSubmit={handleSaveStoreSettings} className="space-y-4 text-xs font-sans">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Section Subtitle / Badge
            </label>
            <input
              type="text"
              value={newsletterSubtitle}
              onChange={(e) => setNewsletterSubtitle(e.target.value)}
              placeholder="e.g., La Maison VIP Privilege"
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
            />
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Main Headline Title
            </label>
            <input
              type="text"
              value={newsletterTitle}
              onChange={(e) => setNewsletterTitle(e.target.value)}
              placeholder="e.g., Unlock 10% Off Your First Order"
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded px-3 py-2 text-xs text-[var(--text)] font-serif focus:outline-none focus:border-[var(--gold)]"
            />
          </div>
        </div>

        <div>
          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
            Newsletter Description
          </label>
          <textarea
            rows={3}
            value={newsletterDesc}
            onChange={(e) => setNewsletterDesc(e.target.value)}
            placeholder="Join our private circle..."
            className="w-full bg-[var(--bg)] border border-[var(--border)] rounded px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Button Label Text
            </label>
            <input
              type="text"
              value={newsletterCtaText}
              onChange={(e) => setNewsletterCtaText(e.target.value)}
              placeholder="e.g., Claim Discount"
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
            />
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1">
              Assign Granted Voucher (Select from active coupons)
            </label>
            <select
              value={newsletterCouponCode}
              onChange={(e) => setNewsletterCouponCode(e.target.value)}
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded px-3 py-2 text-xs font-mono font-bold text-[var(--gold)] focus:outline-none cursor-pointer"
            >
              <option value="">No voucher — newsletter signup only</option>
              {coupons && coupons.length > 0 ? (
                coupons.map((c) => (
                  <option key={c.id} value={c.code}>
                    {c.code} ({c.discountType === "percentage" ? `${c.value}% Off` : `$${c.value} Flat Off`})
                  </option>
                ))
              ) : (
                <option value="WELCOME10">WELCOME10 (10% Off)</option>
              )}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap mt-4">
          <button
            type="submit"
            disabled={isSavingSettings}
            className="px-8 py-3 bg-[var(--gold)] text-black hover:bg-black hover:text-[var(--gold)] text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50"
          >
            {isSavingSettings ? "Saving..." : "Save Newsletter Settings"}
          </button>

          <button
            type="button"
            onClick={() => setTranslationsOpen((prev) => !prev)}
            className={`px-4 py-3 rounded-xl border font-bold uppercase tracking-wider text-[10px] transition-all cursor-pointer active:scale-95 shadow-sm flex items-center gap-1.5 ${
              translationsOpen
                ? "bg-[var(--bg)] text-[var(--text)] border-[var(--gold)]/60"
                : "bg-[var(--bg)] text-[var(--gold)] border-[var(--gold)]/40 hover:bg-[var(--gold)]/10"
            }`}
          >
            <Globe size={13} /> Content Translations
          </button>
        </div>
      </form>

      <NewsletterTranslationsPanel open={translationsOpen} onClose={() => setTranslationsOpen(false)} />
    </div>
  );
}
