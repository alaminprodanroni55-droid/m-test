// components/product/ProductWaitlistModal.tsx
// This client component renders a modal that allows customers to join the
// waitlist for out-of-stock products. When a product variant is temporarily
// unavailable, customers can register their email address to receive an
// automated notification when the item is restocked. The submission is
// handled via the waitlist API and includes the product ID, variant color,
// and selected size for precise inventory notifications.

"use client";

import { ApiError, postJson } from "@/lib/api/client";
import { WaitlistResponseSchema } from "@/lib/api/schemas";
import type { WaitlistRequest } from "@/lib/api/schemas";
import React, { useState } from "react";
import { X } from "lucide-react";
import type { Product } from "@/types/ecommerce";
import { useTranslation } from "@/context/LanguageContext";

interface ProductWaitlistModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  activeColor: string;
  selectedSize: string;
  showToast: (msg: string, type?: "success" | "error" | "info") => void;
  storeName?: string;
}

export function ProductWaitlistModal({
  isOpen,
  onClose,
  product,
  activeColor,
  selectedSize,
  showToast,
  storeName = "Atelier",
}: ProductWaitlistModalProps) {
  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { t } = useTranslation();

  if (!isOpen) return null;

  // Handles form submission: sends the email and product details to the waitlist API.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waitlistEmail) return;

    setIsSubmitting(true);
    try {
      await postJson("/api/waitlist", WaitlistResponseSchema, {
        productId: product.id,
        email: waitlistEmail,
        variant: activeColor,
        size: selectedSize,
      } satisfies WaitlistRequest);

      showToast(t("pdpMod.waitlist.successToast", "Success! You have been registered to our priority waitlist."), "success");
      onClose();
      setWaitlistEmail("");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : t("pdpMod.waitlist.failedToast", "Failed to join waitlist."), "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[320] flex items-center justify-center p-4 animate-fadein font-sans"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl p-6 w-full max-w-sm shadow-2xl relative text-left"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-[var(--muted)] hover:text-white cursor-pointer"
          aria-label={t("pdpMod.waitlist.closeAria", "Close modal")}
        >
          <X size={16} />
        </button>

        <span className="text-[8px] uppercase tracking-[0.3em] text-[var(--gold)] font-bold block mb-1">
          {t("pdpMod.waitlist.tag", "Private Waitlist")}
        </span>
        <h3 className="font-serif text-base font-semibold text-[var(--text)] mb-3">
          {t("pdpMod.waitlist.title", "Notify Me When Available")}
        </h3>
        <p className="text-[11px] text-[var(--muted)] leading-relaxed font-light mb-4">
          {t(
            "pdpMod.waitlist.desc",
            "This limited drop is temporarily reserved. Register your email to receive an automated priority notification the instant new stock arrives."
          )}
        </p>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <input
            type="email"
            required
            value={waitlistEmail}
            onChange={(e) => setWaitlistEmail(e.target.value)}
            placeholder={t("pdpMod.waitlist.emailPlaceholder", "ENTER YOUR EMAIL ADDRESS")}
            className="w-full bg-[var(--bg)] border border-[var(--border)] rounded px-3 py-2.5 text-xs text-[var(--text)] uppercase tracking-wider focus:outline-none"
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 bg-[var(--gold)] text-black font-semibold uppercase tracking-widest rounded transition-colors hover:bg-white hover:text-black cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? t("pdpMod.waitlist.submitting", "Registering...") : t("pdpMod.waitlist.submit", "Join Priority Waitlist")}
          </button>
        </form>
        <p className="text-[8px] text-[var(--muted)] mt-4 text-center uppercase tracking-wider leading-relaxed">
          {t("pdpMod.waitlist.registryNote", "Protected under {storeName} private client registry policy.").replace(
            "{storeName}",
            storeName
          )}
        </p>
      </div>
    </div>
  );
}
