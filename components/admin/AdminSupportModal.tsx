// components/admin/AdminSupportModal.tsx
"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { 
  X, Mail, MessageCircle, Copy, Check, 
  Sparkles, ExternalLink, ShieldCheck, Terminal 
} from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";

interface AdminSupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  brandName?: string;
}

// Support credentials - update with your active contact details
const DEVELOPER_WHATSAPP = "8801868979005"; // International format without '+' (e.g. 88017XXXXXXXX)
const DEVELOPER_EMAIL = "support.maisontheme@gmail.com";
// Version comes from package.json via next.config.js (NEXT_PUBLIC_APP_VERSION)
// so it always matches the released version instead of a stale literal.
const THEME_VERSION = `MAISON v${process.env.NEXT_PUBLIC_APP_VERSION || "1.0.0"} Production`;

export function AdminSupportModal({ isOpen, onClose }: AdminSupportModalProps) {
  const { showToast } = useFeedback();
  const [copied, setCopied] = useState(false);
  const [originUrl, setOriginUrl] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOriginUrl(window.location.origin);
    }
  }, []);

  // Dismiss modal when pressing the Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // System diagnostic summary payload for rapid debugging
  const diagnosticText = `--- MAISON THEME SUPPORT DIAGNOSTICS ---
Store Domain: ${originUrl || "http://localhost:3000"}
Theme Version: ${THEME_VERSION}
Client Browser: ${typeof navigator !== "undefined" ? navigator.userAgent : "N/A"}
Timestamp: ${new Date().toISOString()}
Marketplace Order ID: [Please insert your Codester Order ID here]
Issue Summary: [Describe your issue here]`;

  const handleCopyDiagnostics = async () => {
    if (typeof window !== "undefined") {
      await navigator.clipboard.writeText(diagnosticText);
      setCopied(true);
      showToast("Store diagnostic info copied to clipboard!", "success");
      setTimeout(() => setCopied(false), 2500);
    }
  };

  // Pre-formatted WhatsApp inquiry link
  const encodedWaMessage = encodeURIComponent(
    `⚡ [URGENT MAISON SUPPORT]\n` +
    `Hello Developer, I need urgent assistance with my store.\n` +
    `Store URL: ${originUrl || "Localhost"}\n` +
    `Theme: ${THEME_VERSION}\n` +
    `Codester Order ID: `
  );
  const whatsappUrl = `https://wa.me/${DEVELOPER_WHATSAPP}?text=${encodedWaMessage}`;

  // Pre-formatted Email inquiry link
  const emailSubject = encodeURIComponent(`[MAISON Support Ticket] - Store Assistance Request`);
  const emailBody = encodeURIComponent(
    `Hi Maison Support Team,\n\n` +
    `I need assistance regarding:\n[ ] Setup & Installation\n[ ] Payment Gateways\n[ ] Customization\n\n` +
    `Details of the issue:\n\n\n` +
    `${diagnosticText}`
  );
  const emailMailto = `mailto:${DEVELOPER_EMAIL}?subject=${emailSubject}&body=${emailBody}`;

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/80 backdrop-blur-md z-[999999] flex items-center justify-center p-4 animate-fadein font-sans select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--card-bg)] text-[var(--text)] border border-[var(--gold)]/40 rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl relative text-left space-y-6"
      >
        {/* Dismiss trigger */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 text-[var(--muted)] hover:text-white bg-[var(--bg)] border border-[var(--border)] w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors"
          aria-label="Close modal"
        >
          <X size={15} />
        </button>

        {/* Modal heading */}
        <div className="space-y-1">
          <span className="text-[8.5px] uppercase tracking-[0.3em] text-[var(--gold)] font-bold flex items-center gap-1.5">
            <Sparkles size={12} className="animate-pulse text-[var(--gold)]" />
            Official Developer Support Desk
          </span>
          <h3 className="font-serif text-xl font-bold text-[var(--text)]">
            How Can We Assist Your Boutique?
          </h3>
          <p className="text-xs text-[var(--muted)] font-light leading-relaxed">
            Need help with setup, custom styling, or payment gateway configuration? Select your preferred channel below:
          </p>
        </div>

        {/* Dual channel options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Priority WhatsApp channel */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-4 rounded-2xl bg-green-500/10 hover:bg-green-500/20 border border-green-500/30 hover:border-green-500/60 transition-all flex flex-col justify-between gap-3 group/wa shadow-sm active:scale-95"
          >
            <div className="space-y-1 text-left">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-green-500 text-white rounded-xl w-fit shadow-xs">
                  <MessageCircle size={16} />
                </div>
                <span className="text-[7.5px] uppercase tracking-wider font-extrabold text-green-600 bg-green-500/20 px-2 py-0.5 rounded-full border border-green-500/30">
                  ⚡ Urgent Chat
                </span>
              </div>
              <h4 className="font-serif text-sm font-bold text-green-700 dark:text-green-400 pt-1">
                Priority Live WhatsApp
              </h4>
              <p className="text-[10px] text-[var(--muted)] leading-relaxed font-light">
                Direct instant chat for urgent technical queries &amp; installation debugging.
              </p>
            </div>
            <span className="text-[9px] font-bold uppercase tracking-wider text-green-600 group-hover/wa:underline flex items-center gap-1">
              Start WhatsApp Chat <ExternalLink size={10} />
            </span>
          </a>

          {/* Standard Email ticket channel */}
          <a
            href={emailMailto}
            className="p-4 rounded-2xl bg-[var(--bg)]/60 hover:bg-[var(--gold)]/10 border border-[var(--border)] hover:border-[var(--gold)]/40 transition-all flex flex-col justify-between gap-3 group/mail shadow-sm active:scale-95"
          >
            <div className="space-y-1 text-left">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-[var(--gold)]/20 text-[var(--gold)] rounded-xl w-fit shadow-xs">
                  <Mail size={16} />
                </div>
                <span className="text-[7.5px] uppercase tracking-wider font-bold text-[var(--muted)] bg-[var(--card-bg)] px-2 py-0.5 rounded-full border border-[var(--border)]">
                  Standard Ticket
                </span>
              </div>
              <h4 className="font-serif text-sm font-bold text-[var(--text)] group-hover/mail:text-[var(--gold)] pt-1 transition-colors">
                Official Email Ticket
              </h4>
              <p className="text-[10px] text-[var(--muted)] leading-relaxed font-light">
                Send a detailed support ticket with screenshots &amp; logs (Replied within 24h).
              </p>
            </div>
            <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--gold)] group-hover/mail:underline flex items-center gap-1">
              Open Mail Client ➔
            </span>
          </a>
        </div>

        {/* 1-Click diagnostic copy card */}
        <div className="p-3.5 bg-[var(--bg)]/80 border border-[var(--border)]/70 rounded-2xl space-y-2 text-left">
          <div className="flex items-center justify-between">
            <span className="text-[8px] uppercase tracking-widest font-mono font-bold text-[var(--muted)] flex items-center gap-1">
              <Terminal size={11} className="text-[var(--gold)]" /> System Diagnostics
            </span>
            <button
              type="button"
              onClick={handleCopyDiagnostics}
              className="text-[8.5px] uppercase font-bold text-[var(--gold)] hover:underline flex items-center gap-1 cursor-pointer"
            >
              {copied ? <Check size={11} className="text-green-500" /> : <Copy size={11} />}
              {copied ? "Copied to Clipboard!" : "1-Click Copy Diagnostics"}
            </button>
          </div>
          <p className="text-[9.5px] text-[var(--muted)] font-mono leading-tight truncate">
            {originUrl || "http://localhost:3000"} &bull; {THEME_VERSION}
          </p>
        </div>

        {/* Footer badges */}
        <div className="flex items-center justify-between text-[8px] uppercase tracking-widest text-[var(--muted)] font-mono pt-1 border-t border-[var(--border)]/40">
          <span className="flex items-center gap-1">
            <ShieldCheck size={11} className="text-green-500" /> Verified Item Support
          </span>
          <span>Codester Certified</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
