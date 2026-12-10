// components/admin/settings/EmailSection.tsx
// Settings accordion block: Admin-managed email delivery (Resend API or
// generic SMTP) so buyers configure transactional email without touching
// code. Secrets are encrypted server-side and never echoed back.

"use client";

import React from "react";
import SettingsSection from "./SettingsSection";

export interface EmailConfigState {
  provider: "resend" | "smtp";
  resendApiKey: string;
  resendApiKeyConfigured: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPassword: string;
  smtpPasswordConfigured: boolean;
  fromName: string;
  fromAddress: string;
}

interface EmailSectionProps {
  open: boolean;
  onToggle: () => void;
  emailConfig: EmailConfigState;
  setEmailConfig: React.Dispatch<React.SetStateAction<EmailConfigState>>;
  testEmailAddress: string;
  setTestEmailAddress: (val: string) => void;
  onSendTestEmail: () => void;
  isSendingTestEmail: boolean;
}

const inputClass =
  "w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]";

export default function EmailSection({
  open,
  onToggle,
  emailConfig,
  setEmailConfig,
  testEmailAddress,
  setTestEmailAddress,
  onSendTestEmail,
  isSendingTestEmail,
}: EmailSectionProps) {
  const update = <K extends keyof EmailConfigState>(key: K, value: EmailConfigState[K]) =>
    setEmailConfig((prev) => ({ ...prev, [key]: value }));

  return (
    <SettingsSection
      n={2}
      tag="Transactional Email"
      title="SMTP / Email Delivery Settings"
      open={open}
      onToggle={onToggle}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
            Email Provider
          </label>
          <select
            value={emailConfig.provider}
            onChange={(e) => update("provider", e.target.value as EmailConfigState["provider"])}
            className={inputClass}
          >
            <option value="resend">Resend API</option>
            <option value="smtp">Generic SMTP</option>
          </select>
        </div>

        <div>
          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
            From Address
          </label>
          <input
            type="text"
            value={emailConfig.fromAddress}
            onChange={(e) => update("fromAddress", e.target.value)}
            placeholder="orders@yourbrand.com"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
          From Name
        </label>
        <input
          type="text"
          value={emailConfig.fromName}
          onChange={(e) => update("fromName", e.target.value)}
          placeholder="Maison Orders"
          className={inputClass}
        />
      </div>

      {emailConfig.provider === "resend" ? (
        <div>
          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
            Resend API Key {emailConfig.resendApiKeyConfigured && <span className="text-[var(--gold)]">(saved — leave blank to keep)</span>}
          </label>
          <input
            type="password"
            value={emailConfig.resendApiKey}
            onChange={(e) => update("resendApiKey", e.target.value)}
            placeholder={emailConfig.resendApiKeyConfigured ? "••••••••" : "re_..."}
            autoComplete="new-password"
            className={inputClass}
          />
        </div>
      ) : (
        <div className="p-4 bg-[var(--bg)] border border-[var(--border)] rounded-xl space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">SMTP Host</label>
              <input
                type="text"
                value={emailConfig.smtpHost}
                onChange={(e) => update("smtpHost", e.target.value)}
                placeholder="smtp.yourprovider.com"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">SMTP Port</label>
              <input
                type="number"
                value={emailConfig.smtpPort}
                onChange={(e) => update("smtpPort", Number(e.target.value) || 587)}
                placeholder="587"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">SMTP Username</label>
              <input
                type="text"
                value={emailConfig.smtpUser}
                onChange={(e) => update("smtpUser", e.target.value)}
                autoComplete="off"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                SMTP Password {emailConfig.smtpPasswordConfigured && <span className="text-[var(--gold)]">(saved — leave blank to keep)</span>}
              </label>
              <input
                type="password"
                value={emailConfig.smtpPassword}
                onChange={(e) => update("smtpPassword", e.target.value)}
                placeholder={emailConfig.smtpPasswordConfigured ? "••••••••" : ""}
                autoComplete="new-password"
                className={inputClass}
              />
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer text-xs font-bold uppercase text-[var(--gold)]">
            <input
              type="checkbox"
              checked={emailConfig.smtpSecure}
              onChange={(e) => update("smtpSecure", e.target.checked)}
              className="accent-[var(--gold)] w-4 h-4 cursor-pointer"
            />
            Use TLS/SSL (port 465)
          </label>
        </div>
      )}

      <div className="p-4 bg-[var(--bg)] border border-[var(--border)] rounded-xl flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex-1">
          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
            Send Test Email To
          </label>
          <input
            type="email"
            value={testEmailAddress}
            onChange={(e) => setTestEmailAddress(e.target.value)}
            placeholder="you@yourbrand.com"
            className={inputClass}
          />
        </div>
        <button
          type="button"
          onClick={onSendTestEmail}
          disabled={isSendingTestEmail}
          className="px-5 py-2.5 border border-[var(--gold)] text-[var(--gold)] text-[9.5px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 active:scale-95 hover:bg-[var(--gold)] hover:text-black"
        >
          {isSendingTestEmail ? "Sending..." : "Send Test Email"}
        </button>
      </div>
    </SettingsSection>
  );
}
