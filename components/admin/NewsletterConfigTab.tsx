// components/admin/NewsletterConfigTab.tsx
// This component provides an administrative interface for configuring the
// newsletter section on the homepage. It allows admins to set the title,
// subtitle, description, and call-to-action button text. Additionally, it
// enables the selection of a specific coupon code that is automatically
// granted to users who subscribe via the newsletter form.

"use client";

import React from "react";

interface Coupon {
  id: string;
  code: string;
  discountType: "percentage" | "flat";
  value: number;
  minSubtotal: number;
}

interface NewsletterConfigTabProps {
  handleSaveStoreSettings: (e: React.FormEvent) => void;
  isSavingSettings: boolean;
  newsletterCouponCode: string;
  newsletterCtaText: string;
  newsletterDesc: string;
  newsletterSubtitle: string;
  newsletterTitle: string;
  setNewsletterCouponCode: (value: string) => void;
  setNewsletterCtaText: (value: string) => void;
  setNewsletterDesc: (value: string) => void;
  setNewsletterSubtitle: (value: string) => void;
  setNewsletterTitle: (value: string) => void;
  coupons: Coupon[];
}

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

        <button
          type="submit"
          disabled={isSavingSettings}
          className="px-8 py-3 bg-[var(--gold)] text-black hover:bg-black hover:text-[var(--gold)] text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 mt-4"
        >
          {isSavingSettings ? "Saving..." : "Save Newsletter Settings"}
        </button>
      </form>
    </div>
  );
}
