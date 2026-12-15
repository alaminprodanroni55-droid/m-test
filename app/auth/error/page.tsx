// app/auth/error/page.tsx
// Branded fallback for NextAuth error redirects (failed OAuth, unlinked
// accounts, expired flows). Replaces NextAuth's unstyled default error page,
// which broke out of the storefront's visual language.

export const dynamic = "force-dynamic";

import Link from "next/link";
import { getCachedStoreSettings } from "@/lib/cachedData";
import { getServerTranslation } from "@/lib/server-i18n";

interface AuthErrorPageProps {
  searchParams: Promise<{ error?: string }>;
}

// Maps NextAuth error codes to honest, customer-friendly explanations.
// Each reason resolves through the UI Strings "auth.error" keys so the copy
// stays editable from the admin panel.
function describeError(code: string | undefined, t: (path: string, fallback?: string) => string): string {
  switch (code) {
    case "OAuthAccountNotLinked":
      return t("auth.error.oauthNotLinked", "This Google account is not linked to an existing profile yet. If you already registered with email and password, log in with those credentials first.");
    case "OAuthSignin":
    case "OAuthCallback":
    case "OAuthCreateAccount":
      return t("auth.error.oauthSignin", "We could not complete the Google sign-in. Please try again.");
    case "Verification":
      return t("auth.error.verification", "That sign-in link has expired. Please start again.");
    case "AccessDenied":
      return t("auth.error.accessDenied", "Your sign-in was denied. If you believe this is a mistake, please contact support.");
    case "CredentialsSignin":
      return t("auth.error.credentials", "Invalid email or password.");
    default:
      return t("auth.error.generic", "Something went wrong while signing in. Please try again.");
  }
}

export default async function AuthErrorPage(props: AuthErrorPageProps) {
  const params = await props.searchParams;
  const [settings, t] = await Promise.all([
    getCachedStoreSettings().catch(() => null),
    getServerTranslation(),
  ]);
  const storeName = settings?.storeName || "Maison";
  const message = describeError(params?.error, t);

  return (
    <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center px-6 font-sans">
      <div className="w-full max-w-md bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-xl text-center">
        <span className="font-sans text-[8px] tracking-[0.4em] text-[var(--gold)] uppercase font-bold block mb-1">
          {storeName}
        </span>
        <h1 className="text-xl font-serif text-[var(--text)] tracking-wider mb-2">
          {t("auth.error.title", "Sign-in Issue")}
        </h1>
        <div className="luxe-hairline w-10 mx-auto mb-5" />
        <p className="text-xs text-[var(--muted)] leading-relaxed mb-6">{message}</p>
        <Link
          href="/account"
          className="inline-block w-full py-3 border border-[var(--gold)] text-[var(--gold)] text-xs font-bold uppercase tracking-widest rounded-lg hover:bg-[var(--gold)] hover:text-black transition-colors"
        >
          {t("auth.error.backToLogin", "Back to Login")}
        </Link>
      </div>
    </div>
  );
}
