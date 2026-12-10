// components/admin/settings/GoogleAuthSection.tsx
// Settings accordion block: Google OAuth (social login) credentials. Buyers
// paste their OAuth client id/secret from the Google Cloud Console — no code
// changes or redeploy. The client secret is encrypted server-side and only
// ever echoed back masked.

"use client";

import React from "react";
import SettingsSection from "./SettingsSection";

export interface GoogleAuthConfigState {
  clientId: string;
  googleClientSecret: string;
  googleClientSecretConfigured: boolean;
}

interface GoogleAuthSectionProps {
  open: boolean;
  onToggle: () => void;
  googleAuthConfig: GoogleAuthConfigState;
  setGoogleAuthConfig: React.Dispatch<React.SetStateAction<GoogleAuthConfigState>>;
  onTestGoogle: () => void;
  isTestingGoogle: boolean;
  googleTestResult: string;
}

const inputClass =
  "w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]";

export default function GoogleAuthSection({
  open,
  onToggle,
  googleAuthConfig,
  setGoogleAuthConfig,
  onTestGoogle,
  isTestingGoogle,
  googleTestResult,
}: GoogleAuthSectionProps) {
  const update = <K extends keyof GoogleAuthConfigState>(key: K, value: GoogleAuthConfigState[K]) =>
    setGoogleAuthConfig((prev) => ({ ...prev, [key]: value }));

  return (
    <SettingsSection
      n={16}
      tag="Social Login"
      title="Google OAuth Credentials"
      open={open}
      onToggle={onToggle}
    >
      <div className="space-y-3">
        <p className="text-[10px] text-[var(--muted)] leading-relaxed">
          Enables the &ldquo;Continue with Google&rdquo; button on the login page. In the{" "}
          <strong className="text-[var(--text)]">Google Cloud Console</strong> create an OAuth 2.0
          Client ID (type: Web application) and add your site&apos;s callback URL to the authorised
          redirect URIs.
        </p>

        <div className="p-3 bg-[var(--bg)] border border-[var(--border)] rounded-xl">
          <span className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
            Authorised Redirect URI (copy into Google Cloud Console)
          </span>
          <code className="text-[10px] text-[var(--gold)] break-all">
            {typeof window !== "undefined" ? `${window.location.origin}/api/auth/callback/google` : "/api/auth/callback/google"}
          </code>
        </div>

        <div>
          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
            Google Client ID
          </label>
          <input
            type="text"
            value={googleAuthConfig.clientId}
            onChange={(e) => update("clientId", e.target.value)}
            placeholder="1234567890-abc123.apps.googleusercontent.com"
            autoComplete="off"
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
            Google Client Secret {googleAuthConfig.googleClientSecretConfigured && <span className="text-[var(--gold)]">(saved — leave blank to keep)</span>}
          </label>
          <input
            type="password"
            value={googleAuthConfig.googleClientSecret}
            onChange={(e) => update("googleClientSecret", e.target.value)}
            placeholder={googleAuthConfig.googleClientSecretConfigured ? "••••••••" : "GOCSPX-..."}
            autoComplete="new-password"
            className={inputClass}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <button
            type="button"
            onClick={onTestGoogle}
            disabled={isTestingGoogle}
            className="px-5 py-2.5 border border-[var(--gold)] text-[var(--gold)] text-[9.5px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 active:scale-95 hover:bg-[var(--gold)] hover:text-black"
          >
            {isTestingGoogle ? "Testing..." : "Test Connection"}
          </button>
          {googleTestResult && (
            <span className={`text-[10px] font-bold ${googleTestResult.startsWith("✅") ? "text-emerald-500" : "text-red-500"}`}>
              {googleTestResult}
            </span>
          )}
        </div>
      </div>
    </SettingsSection>
  );
}
