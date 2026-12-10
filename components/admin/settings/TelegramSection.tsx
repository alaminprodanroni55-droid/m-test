// components/admin/settings/TelegramSection.tsx
// Settings accordion block: admin alert bot for Telegram. Buyers connect
// their bot (token + chat id) from the panel — no code changes. The token
// is encrypted server-side and only ever echoed back masked.

"use client";

import React from "react";
import SettingsSection from "./SettingsSection";

export interface TelegramConfigState {
  botToken: string;
  botTokenConfigured: boolean;
  chatId: string;
}

interface TelegramSectionProps {
  open: boolean;
  onToggle: () => void;
  telegramConfig: TelegramConfigState;
  setTelegramConfig: React.Dispatch<React.SetStateAction<TelegramConfigState>>;
  onTestTelegram: () => void;
  isTestingTelegram: boolean;
  telegramTestResult: string;
}

const inputClass =
  "w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]";

export default function TelegramSection({
  open,
  onToggle,
  telegramConfig,
  setTelegramConfig,
  onTestTelegram,
  isTestingTelegram,
  telegramTestResult,
}: TelegramSectionProps) {
  const update = <K extends keyof TelegramConfigState>(key: K, value: TelegramConfigState[K]) =>
    setTelegramConfig((prev) => ({ ...prev, [key]: value }));

  return (
    <SettingsSection
      n={15}
      tag="Admin Notifications"
      title="Telegram Alert Bot"
      open={open}
      onToggle={onToggle}
    >
      <div className="space-y-3">
        <p className="text-[10px] text-[var(--muted)] leading-relaxed">
          Get an instant Telegram message for every new order, contact message and product question.
          Create a bot with <strong className="text-[var(--text)]">@BotFather</strong>, copy the token,
          then add your bot to a group (or chat privately) and copy the chat id.
        </p>

        <div>
          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
            Bot Token {telegramConfig.botTokenConfigured && <span className="text-[var(--gold)]">(saved — leave blank to keep)</span>}
          </label>
          <input
            type="password"
            value={telegramConfig.botToken}
            onChange={(e) => update("botToken", e.target.value)}
            placeholder={telegramConfig.botTokenConfigured ? "••••••••" : "123456:ABC-DEF..."}
            autoComplete="new-password"
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
            Chat ID (user, group or channel)
          </label>
          <input
            type="text"
            value={telegramConfig.chatId}
            onChange={(e) => update("chatId", e.target.value)}
            placeholder="-1001234567890"
            className={inputClass}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <button
            type="button"
            onClick={onTestTelegram}
            disabled={isTestingTelegram}
            className="px-5 py-2.5 border border-[var(--gold)] text-[var(--gold)] text-[9.5px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 active:scale-95 hover:bg-[var(--gold)] hover:text-black"
          >
            {isTestingTelegram ? "Sending..." : "Send Test Message"}
          </button>
          {telegramTestResult && (
            <span className={`text-[10px] font-bold ${telegramTestResult.startsWith("✅") ? "text-emerald-500" : "text-red-500"}`}>
              {telegramTestResult}
            </span>
          )}
        </div>
      </div>
    </SettingsSection>
  );
}
