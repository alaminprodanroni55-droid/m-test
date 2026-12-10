// app/auth/error/page.tsx
// Branded fallback for NextAuth error redirects (failed OAuth, unlinked
// accounts, expired flows). Replaces NextAuth's unstyled default error page,
// which broke out of the storefront's visual language.

export const dynamic = "force-dynamic";

import Link from "next/link";
import { getCachedStoreSettings } from "@/lib/cachedData";

interface AuthErrorPageProps {
  searchParams: Promise<{ error?: string }>;
}

// Maps NextAuth error codes to honest, customer-friendly explanations.
function describeError(code: string | undefined): string {
  switch (code) {
    case "OAuthAccountNotLinked":
      return "This Google account is not linked to an existing profile yet. If you already registered with email and password, log in with those credentials first.";
    case "OAuthSignin":
    case "OAuthCallback":
    case "OAuthCreateAccount":
      return "We could not complete the Google sign-in. Please try again.";
    case "Verification":
      return "That sign-in link has expired. Please start again.";
    case "AccessDenied":
      return "Your sign-in was denied. If you believe this is a mistake, please contact support.";
    case "CredentialsSignin":
      return "Invalid email or password.";
    default:
      return "Something went wrong while signing in. Please try again.";
  }
}

export default async function AuthErrorPage(props: AuthErrorPageProps) {
  const params = await props.searchParams;
  const settings = await getCachedStoreSettings().catch(() => null);
  const storeName = settings?.storeName || "Maison";
  const message = describeError(params?.error);

  return (
    <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center px-6 font-sans">
      <div className="w-full max-w-md bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-xl text-center">
        <span className="font-sans text-[8px] tracking-[0.4em] text-[var(--gold)] uppercase font-bold block mb-1">
          {storeName}
        </span>
        <h1 className="text-xl font-serif text-[var(--text)] tracking-wider mb-2">
          Sign-in Issue
        </h1>
        <div className="w-10 h-0.5 bg-[var(--gold)] mx-auto mb-5" />
        <p className="text-xs text-[var(--muted)] leading-relaxed mb-6">{message}</p>
        <Link
          href="/account"
          className="inline-block w-full py-3 border border-[var(--gold)] text-[var(--gold)] text-xs font-bold uppercase tracking-widest rounded-lg hover:bg-[var(--gold)] hover:text-black transition-colors"
        >
          Back to Login
        </Link>
      </div>
    </div>
  );
}
