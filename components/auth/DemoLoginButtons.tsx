// components/auth/DemoLoginButtons.tsx
// One-click demo access for reviewers and prospective buyers. Renders only
// when the deployment runs in demo mode (NEXT_PUBLIC_DEMO_MODE=true); the
// matching server-side provider is likewise disabled in production
// (lib/auth.ts), so real deployments never expose these entry points.

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { ShieldCheck, User, Loader2 } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";

export const DEMO_LOGIN_ENABLED = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

interface DemoLoginButtonsProps {
  onSuccessRedirect?: (role: "admin" | "customer") => string;
}

export default function DemoLoginButtons({ onSuccessRedirect }: DemoLoginButtonsProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const [pendingRole, setPendingRole] = useState<"admin" | "customer" | null>(null);
  const [error, setError] = useState("");

  if (!DEMO_LOGIN_ENABLED) return null;

  const unavailableMessage = t(
    "account.auth.demoUnavailable",
    "Demo access is unavailable right now. Please try the manual login below."
  );

  const handleDemoLogin = async (role: "admin" | "customer") => {
    setPendingRole(role);
    setError("");
    try {
      const result = await signIn("demo", { role, redirect: false });
      if (result?.error) {
        setError(unavailableMessage);
        setPendingRole(null);
        return;
      }
      router.push(onSuccessRedirect ? onSuccessRedirect(role) : role === "admin" ? "/admin" : "/account");
      router.refresh();
    } catch {
      setError(unavailableMessage);
      setPendingRole(null);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-[var(--border)]" />
        <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--muted)] font-bold">
          {t("account.auth.demoAccess", "One-Click Demo Access")}
        </span>
        <span className="h-px flex-1 bg-[var(--border)]" />
      </div>

      <button
        type="button"
        onClick={() => handleDemoLogin("admin")}
        disabled={pendingRole !== null}
        className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[var(--cobalt,#0B1647)] text-white text-[10px] font-bold uppercase tracking-widest rounded-xl border border-transparent hover:border-[var(--gold)] transition-all cursor-pointer disabled:opacity-60 active:scale-[0.98]"
      >
        {pendingRole === "admin" ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} className="text-[var(--gold)]" />}
        {pendingRole === "admin" ? t("account.auth.demoSigningIn", "Signing in...") : t("account.auth.demoAdmin", "Login as Admin")}
      </button>

      <button
        type="button"
        onClick={() => handleDemoLogin("customer")}
        disabled={pendingRole !== null}
        className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[var(--bg)] text-[var(--text)] text-[10px] font-bold uppercase tracking-widest rounded-xl border border-[var(--border)] hover:border-[var(--gold)] transition-all cursor-pointer disabled:opacity-60 active:scale-[0.98]"
      >
        {pendingRole === "customer" ? <Loader2 size={14} className="animate-spin" /> : <User size={14} className="text-[var(--gold)]" />}
        {pendingRole === "customer" ? t("account.auth.demoSigningIn", "Signing in...") : t("account.auth.demoCustomer", "Login as Customer")}
      </button>

      {error && <p className="text-[10px] text-red-500 text-center">{error}</p>}
    </div>
  );
}
