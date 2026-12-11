"use client";

// app/contact/ContactClient.tsx
// This client component renders the contact page with a luxury contact form,
// store details (email, phone, address, hours), and a success overlay after form submission.
// It includes a triple-layer data resolution strategy: SSR (initial props), Context API,
// local cache (localStorage), and a fallback to ensure zero-flicker loading.

import { ApiError, postJson } from "@/lib/api/client";
import { ContactCreatedResponseSchema } from "@/lib/api/schemas";
import type { ContactInput } from "@/lib/api/schemas";
import type { FormEvent } from "react";
import { useState, useEffect, useCallback } from "react";
import { Mail, Phone, MapPin, Clock, CheckCircle, Sparkles, Send } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
import type { StoreSettings } from "@/types/ecommerce";

interface ContactClientProps {
  initialStoreSettings?: StoreSettings | null;
  kicker?: string;
  title?: string;
  atelierHeading?: string;
  hoursValue?: string;
  formTitle?: string;
}

export default function ContactClient({
  initialStoreSettings,
  kicker,
  title,
  atelierHeading,
  hoursValue,
  formTitle,
}: ContactClientProps) {
  const { showToast } = useFeedback();
  const { storeSettings: contextSettings } = useProducts();
  const { t } = useTranslation();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [isSent, setIsSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Provides haptic feedback on supported devices for a tactile user experience.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try { navigator.vibrate(15); } catch {}
    }
  }, []);

  // Smart triple-layer data resolution: SSR > Context > Local Cache > Fallback.
  const [storeSettings, setStoreSettings] = useState<StoreSettings | null>(() => {
    if (initialStoreSettings && initialStoreSettings.supportEmail) {
      return initialStoreSettings;
    }
    if (contextSettings && contextSettings.supportEmail) {
      return contextSettings;
    }
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("maison_cached_settings");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (parsed && parsed.supportEmail) return parsed;
        } catch (_e) {}
      }
    }
    return null;
  });

  const [isLoading, setIsLoading] = useState<boolean>(() => {
    if (initialStoreSettings?.supportEmail || contextSettings?.supportEmail) return false;
    if (typeof window !== "undefined" && localStorage.getItem("maison_cached_settings")) return false;
    return true;
  });

  // Sync with the initial SSR settings.
  useEffect(() => {
    if (initialStoreSettings && initialStoreSettings.supportEmail) {
      setStoreSettings(initialStoreSettings);
      setIsLoading(false);
    }
  }, [initialStoreSettings]);

  // Fetch live settings in the background and cache them.
  useEffect(() => {
    const fetchLiveSettings = async () => {
      try {
        const res = await fetch("/api/settings");
        if (res.ok) {
          const data = await res.json();
          if (data && data.supportEmail) {
            setStoreSettings(data);
            if (typeof window !== "undefined") {
              localStorage.setItem("maison_cached_settings", JSON.stringify(data));
            }
          }
        }
      } catch (err) {
        console.error("Settings fetch error:", err);
      } finally {
        setIsLoading(false);
      }
    };

    void fetchLiveSettings();
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    triggerHaptic();
    
    try {
      await postJson("/api/contact", ContactCreatedResponseSchema, formData satisfies ContactInput);

      setIsSent(true);
      showToast(t("contact.toast.sent", "Your correspondence has been dispatched to our concierge desk."), "success");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : t("contact.toast.failed", "Failed to submit correspondence. Please try again."), "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const brandName = storeSettings?.storeName || "Maison";

  const rawSuccessBody = t(
    "contact.success.body",
    "Thank you, {name}. Your message has been logged. An official concierge coordinator will respond to {email} within 24 business hours."
  );
  const nameIdx = rawSuccessBody.indexOf("{name}");
  const emailIdx = rawSuccessBody.indexOf("{email}");

  return (
    <div className="min-h-screen bg-[var(--bg)] pt-24 pb-16 font-sans select-none">
      <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-20">

        {/* Page header */}
        <div className="text-center mb-16">
          <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-bold flex items-center justify-center gap-1.5">
            <Sparkles size={11} className="text-[var(--gold)] animate-pulse" />
            {kicker || t("contact.kicker", "Client Services & Support")}
          </span>
          <h1 className="text-3xl md:text-5xl font-normal font-serif text-[var(--text)] tracking-wide">
            {title || t("contact.title", "Boutique Correspondence")}
          </h1>
          <div className="w-12 h-0.5 bg-[var(--gold)] mt-4 mx-auto" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 items-start">

          {/* Left column: contact info with shimmer skeleton loader */}
          <div className="md:col-span-4 flex flex-col gap-6">
            <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 flex flex-col gap-6 text-left shadow-sm">
              <h2 className="font-serif text-lg text-[var(--text)] font-semibold pb-3 border-b border-[var(--border)]/60 flex items-center justify-between">
                <span>{atelierHeading || t("contact.atelier", "{store} Atelier").replace("{store}", brandName)}</span>
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              </h2>

              {isLoading ? (
                /* Premium shimmer loader while data is being fetched */
                <div className="space-y-6 animate-pulse py-2">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="flex items-start gap-3.5">
                      <div className="w-8 h-8 rounded-xl bg-[var(--border)]/60 shrink-0" />
                      <div className="space-y-2 flex-1">
                        <div className="h-2.5 w-1/3 bg-[var(--border)]/60 rounded-full" />
                        <div className="h-3.5 w-3/4 bg-[var(--border)]/40 rounded-xl" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* Live store information */
                <div className="space-y-6 animate-fadein">
                  {[
                    { icon: Mail, label: t("contact.info.email", "Concierge Email"), value: storeSettings?.supportEmail || "support@maison.com" },
                    { icon: Phone, label: t("contact.info.phone", "Private Line"), value: storeSettings?.contactPhone || "+1 (555) 019-2834" },
                    { icon: MapPin, label: t("contact.info.address", "Atelier Address"), value: storeSettings?.storeAddress || "123 Luxury Ave, Suite 100" },
                    { icon: Clock, label: t("contact.info.hours", "Concierge Hours"), value: hoursValue || t("contact.info.hoursValue", "Mon – Fri: 9:00 AM – 6:00 PM EST") },
                  ].map(({ icon: Icon, label, value }) => (
                    <div key={label} className="flex items-start gap-3.5 group">
                      <div className="p-2.5 rounded-xl bg-[var(--gold)]/10 text-[var(--gold)] shrink-0 border border-[var(--gold)]/20 group-hover:scale-110 group-hover:bg-[var(--gold)]/20 transition-all">
                        <Icon size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold mb-0.5">{label}</p>
                        <p className="text-xs text-[var(--text)] font-medium leading-relaxed break-words">{value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right column: contact form */}
          <div className="md:col-span-8 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-10 shadow-sm relative overflow-hidden text-left">
            <h2 className="font-serif text-xl font-semibold text-[var(--text)] mb-6 pb-3 border-b border-[var(--border)]/60 flex items-center justify-between">
              <span>{formTitle || t("contact.form.title", "Send Private Correspondence")}</span>
              <span className="text-[8px] font-mono uppercase tracking-widest text-[var(--muted)]">{t("contact.form.ticketLabel", "Direct Desk Ticket")}</span>
            </h2>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5 font-sans">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold mb-2">
                    {t("contact.form.fullName", "Full Name")}
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder={t("contact.form.namePlaceholder", "e.g. John Doe")}
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-3.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] transition-colors font-medium shadow-sm"
                  />
                </div>
                <div>
                  <label className="block text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold mb-2">
                    {t("contact.form.email", "Email Address")}
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder={t("contact.form.emailPlaceholder", "patron@example.com")}
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-3.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] transition-colors font-medium shadow-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold mb-2">
                  {t("contact.form.subject", "Inquiry Subject")}
                </label>
                <input
                  type="text"
                  required
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  placeholder={t("contact.form.subjectPlaceholder", "e.g. Bespoke Tailoring or Custom Monogram Inquiry")}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-3.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] transition-colors font-medium shadow-sm"
                />
              </div>

              <div>
                <label className="block text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold mb-2">
                  {t("contact.form.message", "Correspondence Message")}
                </label>
                <textarea
                  rows={5}
                  required
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder={t("contact.form.messagePlaceholder", "Detail your bespoke requests, sizing assistance, or feedback...")}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl p-4 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] transition-colors resize-none font-light leading-relaxed shadow-sm"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] font-sans text-xs font-black tracking-widest uppercase transition-all duration-300 rounded-2xl disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-95 border border-transparent hover:border-[var(--gold)] mt-2"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                    {t("contact.form.dispatching", "Dispatching...")}
                  </span>
                ) : (
                  <>
                    <Send size={13} /> {t("contact.form.submit", "Dispatch Message to Concierge ➔")}
                  </>
                )}
              </button>
            </form>

            {/* Success overlay popup */}
            {isSent && (
              <div className="absolute inset-0 bg-[var(--card-bg)]/95 backdrop-blur-md rounded-3xl flex flex-col items-center justify-center p-6 text-center animate-fadein z-20">
                <div className="w-16 h-16 rounded-full bg-green-500/10 border-2 border-green-500 flex items-center justify-center text-green-500 mb-4 animate-bounce">
                  <CheckCircle size={36} />
                </div>
                <h3 className="font-serif text-xl font-bold text-[var(--text)]">{t("contact.success.title", "Correspondence Dispatched")}</h3>
                <p className="text-xs text-[var(--muted)] mt-2 max-w-sm leading-relaxed font-light">
                  {nameIdx !== -1 && emailIdx > nameIdx ? (
                    <>
                      {rawSuccessBody.slice(0, nameIdx)}
                      <strong>{formData.name}</strong>
                      {rawSuccessBody.slice(nameIdx + 6, emailIdx)}
                      <strong>{formData.email}</strong>
                      {rawSuccessBody.slice(emailIdx + 7)}
                    </>
                  ) : (
                    rawSuccessBody.replace("{name}", formData.name).replace("{email}", formData.email)
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setIsSent(false)}
                  className="mt-6 px-6 py-2.5 bg-[var(--gold)] text-black font-bold text-[9px] uppercase tracking-widest rounded-xl hover:bg-white transition-all shadow-md cursor-pointer"
                >
                  {t("contact.success.sendAnother", "Send Another Message")}
                </button>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
