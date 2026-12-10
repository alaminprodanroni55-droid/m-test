// components/product/ProductConsultationModal.tsx
// This client component renders a modal for booking a private video consultation
// with a brand curator. It allows customers to select a preferred date and time
// slot, automatically detects their local timezone, and submits the request via
// the contact API. Upon successful submission, a confirmation message is shown
// and the customer is notified via email.

"use client";

/** Private Video Consultation Booking Modal */

import React, { useState, useEffect } from "react";
import { X, Sparkles, CheckCircle2, Globe, Clock } from "lucide-react";
import type { Product } from "@/types/ecommerce";
import { useTranslation } from "@/context/LanguageContext";

interface ProductConsultationModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  storeName?: string;
  showToast: (msg: string, type?: "success" | "error" | "info") => void;
}

const COMMON_TIMEZONES = [
  { code: "America/New_York", label: "Eastern Time (EST / EDT - US)" },
  { code: "America/Los_Angeles", label: "Pacific Time (PST / PDT - US)" },
  { code: "Europe/London", label: "London Time (GMT / BST - UK)" },
  { code: "Europe/Paris", label: "Central European Time (CET - Europe)" },
  { code: "Asia/Dubai", label: "Gulf Standard Time (GST - Dubai)" },
  { code: "Asia/Dhaka", label: "Bangladesh Time (BST - Dhaka)" },
  { code: "Asia/Tokyo", label: "Japan Standard Time (JST - Tokyo)" },
];

export function ProductConsultationModal({
  isOpen,
  onClose,
  product,
  storeName = "Maison",
  showToast,
}: ProductConsultationModalProps) {
  const [consultName, setConsultName] = useState("");
  const [consultEmail, setConsultEmail] = useState("");
  const [consultDate, setConsultDate] = useState("");
  const [consultTime, setConsultTime] = useState("10:00 AM");
  const [selectedTimezone, setSelectedTimezone] = useState("America/New_York");
  const [detectedTzLabel, setDetectedTzLabel] = useState("");
  const [consultNotes, setConsultNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [consultSuccess, setConsultSuccess] = useState(false);
  const { t } = useTranslation();

  // Auto-detect the user's local timezone when the component mounts.
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (tz) {
          setSelectedTimezone(tz);
          setDetectedTzLabel(tz);
        }
      } catch (e) {
        console.warn("[ProductConsultationModal] Failed to resolve local timezone:", e);
      }
    }
  }, []);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consultName || !consultEmail || !consultDate || !consultTime) {
      showToast(t("pdpMod.consult.fieldsToast", "Please complete all required appointment fields."), "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: consultName,
          email: consultEmail,
          subject: `[Private Video Consultation Request] - ${product.title}`,
          message: `Appointment Request Details:\nProduct: ${product.title} (ID: #${product.id})\nRequested Date: ${consultDate}\nRequested Time Slot: ${consultTime}\nTimezone: ${selectedTimezone}\nClient Notes: ${consultNotes || "None"}`,
        }),
      });

      if (res.ok) {
        setConsultSuccess(true);
        showToast(t("pdpMod.consult.submittedToast", "Private consultation requested! Check your inbox."), "success");
      } else {
        showToast(t("pdpMod.consult.failedToast", "Failed to schedule consultation."), "error");
      }
    } catch (_err) {
      showToast(t("pdpMod.consult.connectionToast", "Connection error."), "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/75 backdrop-blur-md z-[99999] flex items-center justify-center p-4 animate-fadein font-sans select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 w-full max-w-md shadow-2xl relative text-left"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 text-[var(--muted)] hover:text-white cursor-pointer w-8 h-8 rounded-full bg-[var(--bg)] border border-[var(--border)] flex items-center justify-center"
          aria-label={t("pdpMod.consult.closeAria", "Close modal")}
        >
          <X size={16} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2 text-[var(--gold)] font-bold text-[9px] uppercase tracking-[0.25em] mb-1">
          <Sparkles size={13} />
          <span>{t("pdpMod.consult.header", "{storeName} Private Concierge").replace("{storeName}", storeName)}</span>
        </div>
        <h3 className="font-serif text-lg font-semibold text-[var(--text)] mb-1">
          {t("pdpMod.consult.title", "Book Private Video Consultation")}
        </h3>
        <p className="text-[11px] text-[var(--muted)] font-light leading-relaxed mb-4">
          {t(
            "pdpMod.consult.desc",
            "Schedule a 1-on-1 virtual session with our master curators to inspect “{title}”, review sizing, or discuss bespoke options."
          ).replace("{title}", product.title)}
        </p>

        {consultSuccess ? (
          <div className="p-6 bg-[var(--bg)] border border-[var(--gold)]/30 rounded-2xl text-center space-y-3 animate-fadein">
            <CheckCircle2 size={36} className="text-green-500 mx-auto animate-bounce" />
            <h4 className="font-serif text-sm font-bold text-[var(--text)]">
              {t("pdpMod.consult.successTitle", "Consultation Request Dispatched")}
            </h4>
            <p className="text-[10px] text-[var(--muted)] font-light leading-relaxed">
              {t("pdpMod.consult.successPrefix", "Thank you,")}{" "}
              <strong>{consultName}</strong>
              {t("pdpMod.consult.successMid", ". A private curator will confirm your appointment for")}{" "}
              <strong>
                {consultDate} at {consultTime} ({selectedTimezone})
              </strong>{" "}
              {t("pdpMod.consult.successSuffix", "via email.")}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 bg-[var(--gold)] text-black text-[9px] font-bold uppercase tracking-widest rounded-xl hover:bg-white transition-colors cursor-pointer mt-2"
            >
              {t("pdpMod.consult.closeWindow", "Close Window")}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs font-sans">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[8px] uppercase font-bold text-[var(--muted)] mb-1">
                  {t("pdpMod.consult.fullName", "Your Full Name")}
                </label>
                <input
                  type="text"
                  required
                  value={consultName}
                  onChange={(e) => setConsultName(e.target.value)}
                  placeholder="Sofia Rossi"
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[var(--gold)] text-[var(--text)]"
                />
              </div>
              <div>
                <label className="block text-[8px] uppercase font-bold text-[var(--muted)] mb-1">
                  {t("pdpMod.consult.emailLabel", "Email Address")}
                </label>
                <input
                  type="email"
                  required
                  value={consultEmail}
                  onChange={(e) => setConsultEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[var(--gold)] text-[var(--text)]"
                />
              </div>
            </div>

            {/* Global timezone selector with auto-detection */}
            <div>
              <label className="block text-[8px] uppercase font-bold text-[var(--gold)] mb-1 flex items-center gap-1">
                <Globe size={11} /> {t("pdpMod.consult.tzLabel", "Client Timezone (Auto-Detected)")}
              </label>
              <select
                value={selectedTimezone}
                onChange={(e) => setSelectedTimezone(e.target.value)}
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-[11px] font-mono font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
              >
                {detectedTzLabel && (
                  <option value={detectedTzLabel}>{t("pdpMod.consult.localTz", "📍 Local ({tz})").replace("{tz}", detectedTzLabel)}</option>
                )}
                {COMMON_TIMEZONES.map((tz) => (
                  <option key={tz.code} value={tz.code}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[8px] uppercase font-bold text-[var(--muted)] mb-1">
                  {t("pdpMod.consult.dateLabel", "Preferred Date")}
                </label>
                <input
                  type="date"
                  required
                  value={consultDate}
                  onChange={(e) => setConsultDate(e.target.value)}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[var(--gold)] text-[var(--text)]"
                />
              </div>
              <div>
                <label className="block text-[8px] uppercase font-bold text-[var(--muted)] mb-1 flex items-center gap-1">
                  <Clock size={10} /> {t("pdpMod.consult.timeSlot", "Time Slot")}
                </label>
                <select
                  value={consultTime}
                  onChange={(e) => setConsultTime(e.target.value)}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[var(--gold)] text-[var(--text)] cursor-pointer font-semibold"
                >
                  <option value="10:00 AM">10:00 AM</option>
                  <option value="02:00 PM">02:00 PM</option>
                  <option value="06:00 PM">06:00 PM</option>
                  <option value="09:00 PM">09:00 PM</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[8px] uppercase font-bold text-[var(--muted)] mb-1">
                {t("pdpMod.consult.notesLabel", "Notes / Requirements (Optional)")}
              </label>
              <textarea
                rows={2}
                value={consultNotes}
                onChange={(e) => setConsultNotes(e.target.value)}
                placeholder={t("pdpMod.consult.notesPlaceholder", "Mention any specific sizing or styling questions...")}
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[var(--gold)] text-[var(--text)] resize-none font-light"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] text-[9px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 mt-2 border border-transparent hover:border-[var(--gold)] active:scale-95 shadow-md"
            >
              {isSubmitting
                ? t("pdpMod.consult.submitting", "Booking Session...")
                : t("pdpMod.consult.submit", "Confirm Private Video Appointment")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
