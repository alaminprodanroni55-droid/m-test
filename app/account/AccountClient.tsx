// app/account/AccountClient.tsx
//
// Controller for the account dashboard. Handles authentication, session state,
// and lazy-loads the Profile / Orders / Addresses / Wallet tabs via
// `next/dynamic` for code splitting. Patron data comes from `/api/patron` and
// is kept in sync with the NextAuth session; user feedback is surfaced
// through the shared FeedbackContext (toasts + confirm dialogs).

"use client";

import { ApiError, postJson } from "@/lib/api/client";
import { RegisterResponseSchema, PasswordResetResponseSchema } from "@/lib/api/schemas";
import type { RegisterRequest } from "@/lib/api/schemas";
import type { FormEvent} from "react";
import { useState, useEffect, useMemo, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession, signIn, signOut, getSession, getProviders } from "next-auth/react";
import {
  User as UserIcon, Package, MapPin, Wallet, LogOut,
  Mail, Lock, Eye, EyeOff, ShieldCheck
} from "lucide-react";
import DemoLoginButtons from "@/components/auth/DemoLoginButtons";
import { PAGE_CONTAINER } from "@/components/ui/PageContainer";
import { useFeedback } from "@/context/FeedbackContext";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
import { formatLocalizedDate } from "@/lib/i18n-content";
import type { ProfileData } from "./tabs/ProfileTab";
import type { Order } from "./tabs/OrdersTab";
import type { Address } from "./tabs/AddressesTab";
import type { WalletTx } from "./tabs/WalletTab";

// Shared placeholder shown while a lazy-loaded tab chunk is being fetched.
const TabSkeleton = () => (
  <div className="space-y-4 animate-pulse">
    <div className="h-6 w-1/4 bg-[var(--border)]/60 rounded-lg" />
    <div className="h-28 w-full bg-[var(--border)]/30 rounded-2xl mt-4" />
  </div>
);

// Dynamic imports keep each tab out of the initial bundle; the chunk only
// loads when the user actually navigates to that tab.
const ProfileTab = dynamic(() => import("./tabs/ProfileTab"), { loading: () => <TabSkeleton /> });
const OrdersTab = dynamic(() => import("./tabs/OrdersTab"), { loading: () => <TabSkeleton /> });
const AddressesTab = dynamic(() => import("./tabs/AddressesTab"), { loading: () => <TabSkeleton /> });
const WalletTab = dynamic(() => import("./tabs/WalletTab"), { loading: () => <TabSkeleton /> });

type TabType = "profile" | "orders" | "addresses" | "wallet";

// Shapes mirroring the raw JSON returned by the patron API.
// Kept separate from the UI-facing types because `date` arrives as
// string | Date and needs normalisation before use.
interface RawPatronOrder {
  id: string;
  date: string | Date;
  status?: string;
  total: number;
  items: string;
  patronName?: string;
  phone?: string;
  address?: string;
  city?: string;
  postcode?: string;
}

interface WalletConfigParsed {
  enabled?: boolean;
  showBanners?: boolean;
  cashbackPercent?: number;
  welcomeBonus?: number;
}

interface AccountClientProps {
  initialProfile?: ProfileData | null;
  initialBalance?: number;
  initialAddresses?: Address[];
  initialOrders?: Order[];
  initialWalletTransactions?: WalletTx[];
}

export default function AccountClient({
  initialProfile = null,
  initialBalance = 0,
  initialAddresses = [],
  initialOrders = [],
  initialWalletTransactions = [],
}: AccountClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const { showToast, showConfirm } = useFeedback();
  const { products, storeSettings } = useProducts();
  const { t, language } = useTranslation();

  // Store name and currency come from global settings, with brand defaults
  // so the UI still renders if settings haven't loaded yet.
  const storeName = storeSettings?.storeName || "Maison";
  const currency = storeSettings?.currencySymbol || "$";

  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>("profile");

  // Login / registration form state.
  const [loginName, setLoginName] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginConfirmPassword, setLoginConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);

  // Google sign-in only renders when the server actually exposes the
  // provider — without this, the button promised a flow the store had not
  // configured and bounced visitors to a raw NextAuth page.
  const [hasGoogleProvider, setHasGoogleProvider] = useState(false);

  // Password recovery: forgot-password request mode and the set-new-password
  // mode (entered via /account?reset=<token> from the reset email).
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [resetToken, setResetToken] = useState("");
  const [isResetting, setIsResetting] = useState(false);

  // Seed state from server-provided props so the first paint has real data
  // instead of flashing empty fields.
  const [profile, setProfile] = useState<ProfileData>(
    initialProfile || {
      name: session?.user?.name || "",
      email: session?.user?.email || "",
      phone: "",
      joined: "",
      image: session?.user?.image || "",
    }
  );
  const [balance, setBalance] = useState<number>(initialBalance);
  const [addresses, setAddresses] = useState<Address[]>(initialAddresses);
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [walletTransactions, setWalletTransactions] = useState<WalletTx[]>(initialWalletTransactions);

  // Wallet settings are persisted inside the generic `statsConfig` JSON blob
  // on store settings, so they need parsing here. Falls back to safe defaults
  // if the field is missing, malformed, or explicitly disabled.
  const walletConfig = useMemo(() => {
    const rawStatsConfig = storeSettings?.statsConfig;
    if (rawStatsConfig) {
      try {
        const parsed: WalletConfigParsed =
          typeof rawStatsConfig === "string"
            ? JSON.parse(rawStatsConfig)
            : (rawStatsConfig as unknown as WalletConfigParsed);

        return {
          enabled: parsed.enabled !== false,
          showBanners: parsed.showBanners !== false,
          cashbackPercent: Number(parsed.cashbackPercent ?? 5),
          welcomeBonusAmount: Number(parsed.welcomeBonus ?? 25),
        };
      } catch (e) {
        console.warn("Wallet config parsing error:", e);
      }
    }
    return { enabled: true, showBanners: true, cashbackPercent: 5, welcomeBonusAmount: 25 };
  }, [storeSettings]);

  // Kept in a ref so the hydration fetch formats dates with the current
  // language without re-running (a language switch must never wipe
  // in-progress profile or address edits by refetching over local state).
  const languageRef = useRef(language);
  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  // Client-side hydration + data fallback.
  useEffect(() => {
    setMounted(true);

    // Detect which auth providers the server exposes for this deployment.
    getProviders()
      .then((providers) => setHasGoogleProvider(Boolean(providers?.google)))
      .catch(() => setHasGoogleProvider(false));

    // A reset link from the recovery email enters here: pick up the token,
    // then strip it from the URL so it is not left lying in the address bar.
    const urlToken = searchParams.get("reset");
    if (urlToken && /^[a-f0-9]{64}$/i.test(urlToken)) {
      setResetToken(urlToken);
      setIsForgotMode(false);
      window.history.replaceState(null, "", "/account");
    }

    // If the server already shipped the hydrated profile (which carries the
    // full address/order/balance payload), skip the client-side fetch —
    // otherwise users with zero orders would trigger a redundant request on
    // every page load. A null profile means server hydration fell back, so
    // the client retry here is the safety net.
    if (initialProfile) return;

    if (status === "authenticated") {
      fetch("/api/patron")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data) {
            setProfile({
              name: data.name || "Patron",
              email: data.email || "",
              phone: data.phone || "",
              joined: formatLocalizedDate(data.joinedDate || Date.now(), languageRef.current),
              image: data.image || "",
              demoProtected: data.demoProtected === true,
            });
            if (typeof data.balance === "number") setBalance(data.balance);
            if (Array.isArray(data.walletTransactions)) setWalletTransactions(data.walletTransactions);
            if (Array.isArray(data.addresses)) setAddresses(data.addresses);
            if (Array.isArray(data.orders)) {
              setOrders(
                data.orders.map((o: RawPatronOrder) => ({
                  id: o.id,
                  date: formatLocalizedDate(o.date, languageRef.current),
                  status: o.status || "Ordered",
                  total: o.total,
                  items: o.items,
                  patronName: o.patronName,
                  phone: o.phone,
                  address: o.address,
                  city: o.city,
                  postcode: o.postcode,
                }))
              );
            }
          }
        })
        .catch(() => {});
    }
  }, [status, initialProfile, searchParams]);

  // A revoked session (password changed elsewhere) surfaces as an
  // authenticated status with an empty user — clean up with a real sign-out.
  useEffect(() => {
    if (status === "authenticated" && session && !session.user?.id) {
      signOut({ callbackUrl: "/account" });
    }
  }, [status, session]);

  // Guard against SSR/CSR mismatch before we know the session state.
  if (!mounted) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center font-sans">
        <div className="animate-pulse font-serif text-[var(--gold)] text-sm tracking-widest uppercase">
          {t("account.auth.verifying", "Verifying Credentials...")}
        </div>
      </div>
    );
  }

  // Requests a password recovery email. The server answers identically for
  // existing and unknown accounts, so the shared success state is honest.
  const handleForgotPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!loginEmail) {
      showToast(t("account.auth.fillRequired", "Please fill out required fields."), "error");
      return;
    }
    setIsLoggingIn(true);
    try {
      await postJson("/api/auth/forgot-password", PasswordResetResponseSchema, { email: loginEmail });
      setForgotSent(true);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : t("account.auth.forgotFailed", "Could not send the reset email. Please try again."),
        "error"
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Consumes the emailed token and sets the new password.
  const handlePasswordReset = async (e: FormEvent) => {
    e.preventDefault();
    if (loginPassword.length < 8) {
      showToast(t("account.auth.passwordMin", "Password must be at least 8 characters long."), "error");
      return;
    }
    if (loginPassword !== loginConfirmPassword) {
      showToast(t("account.auth.passwordMismatch", "Passwords do not match. Please re-check."), "error");
      return;
    }
    setIsResetting(true);
    try {
      const result = await postJson("/api/auth/reset-password", PasswordResetResponseSchema, {
        token: resetToken,
        password: loginPassword,
      });
      showToast(t("account.auth.resetSuccess", result.message), "success");
      setResetToken("");
      setLoginPassword("");
      setLoginConfirmPassword("");
      setIsSignUp(false);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : t("account.auth.resetFailed", "Could not update the password. Please request a new link."),
        "error"
      );
    } finally {
      setIsResetting(false);
    }
  };

   // Handles both login and registration with role-based routing.
  const handleCredentialsLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) {
      showToast(t("account.auth.fillRequired", "Please fill out required fields."), "error");
      return;
    }

    if (isSignUp) {
      if (loginPassword.length < 8) {
        showToast(t("account.auth.passwordMin", "Password must be at least 8 characters long."), "error");
        return;
      }

      if (loginPassword !== loginConfirmPassword) {
        showToast(t("account.auth.passwordMismatch", "Passwords do not match. Please re-check."), "error");
        return;
      }
    }

    setIsLoggingIn(true);

    try {
      // Handle user registration if on sign-up mode
      if (isSignUp) {
        try {
          await postJson("/api/auth/register", RegisterResponseSchema, {
            name: loginName,
            email: loginEmail,
            password: loginPassword,
          } satisfies RegisterRequest);
        } catch (err) {
          showToast(err instanceof ApiError ? err.message : t("account.auth.registerFailed", "Failed to create account."), "error");
          setIsLoggingIn(false);
          return;
        }

        // The welcome bonus only lands when the wallet feature is enabled —
        // the toast must not promise credits the register API never grants.
        showToast(
          walletConfig.enabled
            ? t("account.auth.registerSuccess", "Account created successfully with welcome bonus!")
            : t("account.auth.registerSuccessNoWallet", "Account created successfully! Welcome to the private circle."),
          "success"
        );
      }

      // Execute credentials authentication
      const result = await signIn("credentials", {
        email: loginEmail,
        password: loginPassword,
        redirect: false,
      });

      if (result?.error) {
        // NextAuth surfaces the thrown authorize error message verbatim in
        // result.error. The server throws stable codes (lib/auth.ts) so the
        // honest reason — throttle, suspension — reaches the user instead of
        // a blanket "invalid credentials" for every failure.
        const error = result.error;
        if (error.includes("LOGIN_THROTTLED")) {
          showToast(
            t(
              "account.auth.loginThrottled",
              "Too many login attempts for this account. Please try again in a few minutes."
            ),
            "error"
          );
        } else if (error.includes("ACCOUNT_SUSPENDED")) {
          showToast(
            t("account.auth.accountSuspended", "Your account has been suspended by administration."),
            "error"
          );
        } else {
          showToast(t("account.auth.invalidCredentials", "Invalid email or password."), "error");
        }
        setIsLoggingIn(false);
        return;
      }

      // Retrieve fresh session to evaluate authorization role
      const freshSession = await getSession();
      const isAdmin = freshSession?.user?.role === "admin";

      if (isAdmin) {
        showToast(t("account.auth.adminWelcome", "Welcome Administrator! Opening Concierge Desk..."), "success");
        const callbackUrl = searchParams.get("callbackUrl");
        const targetUrl = callbackUrl && callbackUrl.startsWith("/admin") ? callbackUrl : "/admin";

        // Hard redirect to propagate session cookies and rebuild server layout
        setTimeout(() => {
          window.location.href = targetUrl;
        }, 500);
      } else {
        showToast(t("account.auth.loggedIn", "Logged in to {store} Private Circle.").replace("{store}", storeName), "success");
        const callbackUrl = searchParams.get("callbackUrl");
        // Same-origin paths only: external and protocol-relative URLs
        // (https://…, //…) would turn login into an open redirect.
        if (callbackUrl && callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")) {
          router.push(callbackUrl);
        } else {
          router.refresh();
        }
      }
    } catch (error) {
      console.error("Login exception:", error);
      showToast(t("account.auth.authError", "Authentication error. Please try again."), "error");
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Logout goes through a confirm dialog to prevent accidental sign-out.
  const handleLogout = () => {
    showConfirm({
      title: t("account.auth.logoutTitle", "Logout Confirmation"),
      message: t("account.auth.logoutMessage", "Are you sure you want to log out from your {store} private account?").replace("{store}", storeName),
      onConfirm: () => signOut({ callbackUrl: "/" }),
    });
  };

  // Set-new-password mode, entered from the emailed reset link — reachable
  // whether or not a session cookie happens to exist.
  if (resetToken) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center px-6 font-sans">
        <div className="w-full max-w-md bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-xl text-center">
          <div className="flex flex-col items-center gap-1.5 mb-6">
            <span className="font-sans text-[8px] tracking-[0.4em] text-[var(--gold)] uppercase font-bold block mb-1">
              {t("account.auth.portalTitle", "Private Access Portal")}
            </span>
            <h1 className="text-2xl font-serif font-normal text-[var(--text)] tracking-wider">
              {t("account.auth.resetTitle", "Choose a New Password")}
            </h1>
            <div className="luxe-hairline w-10 mt-2" />
          </div>

          <form onSubmit={handlePasswordReset} className="space-y-4 text-left">
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-2">
                {t("account.auth.newPassword", "New Password")}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md pl-10 pr-10 py-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] transition-colors"
                />
                <Lock size={14} className="absolute left-3.5 top-3.5 text-[var(--muted)]" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-[var(--muted)] hover:text-[var(--gold)] cursor-pointer focus:outline-none transition-colors"
                  title={showPassword ? t("account.auth.hidePassword", "Hide password") : t("account.auth.showPassword", "Show password")}
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              <span className="block text-[8px] text-[var(--gold)] font-mono mt-1">{t("account.auth.passwordHint", "Min. 8 chars")}</span>
            </div>

            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-2">
                {t("account.auth.confirmPassword", "Confirm Password")}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={loginConfirmPassword}
                  onChange={(e) => setLoginConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md pl-10 pr-10 py-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] transition-colors"
                />
                <Lock size={14} className="absolute left-3.5 top-3.5 text-[var(--muted)]" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isResetting}
              className="w-full py-3 bg-[var(--gold)] text-black text-[10px] font-bold uppercase tracking-widest rounded-lg hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer"
            >
              {isResetting ? t("account.auth.processing", "Processing...") : t("account.auth.resetSubmit", "Update Password")}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Forgot-password request mode.
  if (status === "unauthenticated" && !session && isForgotMode) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center px-6 font-sans">
        <div className="w-full max-w-md bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-xl text-center">
          <div className="flex flex-col items-center gap-1.5 mb-6">
            <span className="font-sans text-[8px] tracking-[0.4em] text-[var(--gold)] uppercase font-bold block mb-1">
              {t("account.auth.portalTitle", "Private Access Portal")}
            </span>
            <h1 className="text-2xl font-serif font-normal text-[var(--text)] tracking-wider">
              {t("account.auth.forgotTitle", "Reset Your Password")}
            </h1>
            <div className="luxe-hairline w-10 mt-2" />
          </div>

          {forgotSent ? (
            <div className="space-y-5">
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                {t("account.auth.forgotSent", "If an account exists for this email, a reset link has been sent. Please check your inbox — the link is valid for 30 minutes.")}
              </p>
              <button
                type="button"
                onClick={() => { setIsForgotMode(false); setForgotSent(false); }}
                className="w-full py-3 border border-[var(--gold)] text-[var(--gold)] text-xs font-bold uppercase tracking-widest rounded-lg hover:bg-[var(--gold)] hover:text-black transition-colors cursor-pointer"
              >
                {t("account.auth.backToLogin", "Back to Login")}
              </button>
            </div>
          ) : (
            <form onSubmit={handleForgotPassword} className="space-y-4 text-left">
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                {t("account.auth.forgotIntro", "Enter the email linked to your private account and we will send you a reset link.")}
              </p>
              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-2">
                  {t("account.auth.email", "Email Address")}
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="patron@example.com"
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md pl-10 pr-4 py-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] transition-colors"
                  />
                  <Mail size={14} className="absolute left-3.5 top-3.5 text-[var(--muted)]" />
                </div>
              </div>
              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-3 bg-[var(--gold)] text-black text-[10px] font-bold uppercase tracking-widest rounded-lg hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer"
              >
                {isLoggingIn ? t("account.auth.processing", "Processing...") : t("account.auth.forgotSubmit", "Send Reset Link")}
              </button>
              <button
                type="button"
                onClick={() => setIsForgotMode(false)}
                className="w-full text-[10px] text-[var(--muted)] hover:text-[var(--gold)] uppercase tracking-widest font-bold cursor-pointer bg-transparent border-none"
              >
                {t("account.auth.backToLogin", "Back to Login")}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Unauthenticated visitors see the login / register portal.
  if (status === "unauthenticated" && !session) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center px-6 font-sans">
        <div className="w-full max-w-md bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-xl text-center">
          <div className="flex flex-col items-center gap-1.5 mb-6">
            <span className="font-sans text-[8px] tracking-[0.4em] text-[var(--gold)] uppercase font-bold block mb-1">
              {t("account.auth.portalTitle", "Private Access Portal")}
            </span>
            <h1 className="text-2xl font-serif font-normal text-[var(--text)] tracking-wider">
              {t("account.auth.memberBrand", "{store} Private Member").replace("{store}", storeName)}
            </h1>
            <div className="luxe-hairline w-10 mt-2" />
          </div>

          <form onSubmit={handleCredentialsLogin} className="space-y-4 text-left">
            {isSignUp && (
              <div className="animate-fadein">
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-2">
                  {t("account.auth.fullName", "Full Name")}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required={isSignUp}
                    autoComplete="name"
                    value={loginName}
                    onChange={(e) => setLoginName(e.target.value)}
                    placeholder={t("account.auth.namePlaceholder", "John Doe")}
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md pl-10 pr-4 py-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] transition-colors"
                  />
                  <UserIcon size={14} className="absolute left-3.5 top-3.5 text-[var(--muted)]" />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-2">
                {t("account.auth.email", "Email Address")}
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="patron@example.com"
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md pl-10 pr-4 py-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] transition-colors"
                />
                <Mail size={14} className="absolute left-3.5 top-3.5 text-[var(--muted)]" />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold">
                  {t("account.auth.password", "Private Password")}
                </label>
                {!isSignUp && (
                  <button
                    type="button"
                    onClick={() => { setIsForgotMode(true); setForgotSent(false); }}
                    className="text-[8px] text-[var(--muted)] hover:text-[var(--gold)] font-bold cursor-pointer bg-transparent border-none"
                  >
                    {t("account.auth.forgotLink", "Forgot password?")}
                  </button>
                )}
                {isSignUp && (
                  <span className="text-[8px] text-[var(--gold)] font-mono">{t("account.auth.passwordHint", "Min. 8 chars")}</span>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={isSignUp ? 8 : 1}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md pl-10 pr-10 py-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] transition-colors"
                />
                <Lock size={14} className="absolute left-3.5 top-3.5 text-[var(--muted)]" />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-[var(--muted)] hover:text-[var(--gold)] cursor-pointer focus:outline-none transition-colors"
                  title={showPassword ? t("account.auth.hidePassword", "Hide password") : t("account.auth.showPassword", "Show password")}
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {isSignUp && (
              <div className="animate-fadein">
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-2">
                  {t("account.auth.confirmPassword", "Confirm Password")}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required={isSignUp}
                    autoComplete="new-password"
                    value={loginConfirmPassword}
                    onChange={(e) => setLoginConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md pl-10 pr-10 py-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] transition-colors"
                  />
                  <Lock size={14} className="absolute left-3.5 top-3.5 text-[var(--muted)]" />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-[var(--muted)] hover:text-[var(--gold)] cursor-pointer focus:outline-none transition-colors"
                    title={showPassword ? t("account.auth.hidePassword", "Hide password") : t("account.auth.showPassword", "Show password")}
                  >
                    {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3.5 bg-[var(--gold)] text-black hover:bg-black hover:text-[var(--gold)] font-sans text-xs font-bold tracking-widest uppercase transition-colors rounded-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoggingIn ? t("account.auth.processing", "Processing...") : isSignUp ? t("account.auth.createAccount", "Create Private Account") : t("account.auth.enterLounge", "Enter Private Lounge")}
            </button>
          </form>

          {!isSignUp && (
            <div className="mt-5">
              <DemoLoginButtons />
            </div>
          )}

          <p className="text-xs text-[var(--muted)] mt-4">
            {isSignUp ? t("account.auth.haveAccount", "Already have a private account? ") : t("account.auth.newHere", "New to {store} Private Circle? ").replace("{store}", storeName)}
            <button
              type="button"
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-[var(--gold)] hover:underline font-bold cursor-pointer bg-transparent border-none"
            >
              {isSignUp ? t("account.auth.loginHere", "Login here") : t("account.auth.registerHere", "Register / Sign Up here")}
            </button>
          </p>

          {hasGoogleProvider && (
          <div className="relative flex py-4 items-center select-none">
            <div className="flex-grow border-t border-[var(--border)]/60" />
            <span className="flex-shrink mx-4 text-[8px] text-[var(--muted)] uppercase tracking-widest font-bold">
              {t("account.auth.orConnect", "Or Connect Via")}
            </span>
            <div className="flex-grow border-t border-[var(--border)]/60" />
          </div>
          )}

          {hasGoogleProvider && (
          <button
            type="button"
            onClick={() => signIn("google")}
            className="w-full py-3 border border-[var(--border)] hover:border-[var(--gold)] text-[var(--text)] hover:text-[var(--gold)] font-sans text-xs font-semibold rounded-lg flex items-center justify-center gap-2.5 bg-[var(--bg)] transition-all cursor-pointer hover:bg-[var(--card-bg)] shadow-sm"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.12 2.53-2.29 3.35v2.77h3.7c2.16-3.19 3.23-7.59 3.23-11.13z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.7-2.77c-1.02.69-2.33 1.1-3.58 1.1-2.76 0-5.1-1.86-5.94-4.36H2.18v2.84C4 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M6.06 14.31a7.18 7.18 0 0 1 0-2.62V8.85H2.18a11.99 11.99 0 0 0 0 5.46l3.88-2.84z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 4 3.47 2.18 7.02l3.88 2.84c.84-2.5 3.18-4.32 6-4.32z" />
            </svg>
            {t("account.auth.google", "Continue with Google")}
          </button>
          )}
        </div>
      </div>
    );
  }

  // Tab button styling; active tab gets the gold fill.
  const tabClass = (tab: TabType) =>
    `flex items-center gap-3 px-4 py-3 text-xs uppercase tracking-wider rounded-xl transition-all flex-shrink-0 cursor-pointer ${
      activeTab === tab
        ? "bg-[var(--gold)] text-black font-semibold shadow-sm"
        : "text-[var(--text)]/70 hover:text-[var(--gold)] hover:bg-[var(--bg)]"
    }`;

  // Authenticated dashboard layout.
  return (
    <div className="min-h-screen bg-[var(--bg)] pt-24 pb-16 font-sans">
      <div className={PAGE_CONTAINER}>
        <div className="text-center mb-12">
          <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-bold">
            {t("account.dashboard.directory", "Private Member Directory")}
          </span>
          <h1 className="text-3xl md:text-4xl font-normal font-serif text-[var(--text)] tracking-wide">
            {t("account.dashboard.myAccount", "My Account")}
          </h1>
          <div className="luxe-hairline w-10 mt-4 mx-auto" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Sidebar — the wallet entry is hidden when the feature is disabled
              in store settings. */}
          <nav className="md:col-span-3 flex overflow-x-auto md:flex-col gap-2 bg-[var(--card-bg)] p-3 rounded-2xl border border-[var(--border)] no-scrollbar select-none">
            {/* Quick access link for administrators */}
            {session?.user?.role === "admin" && (
              <Link
                href="/admin"
                className="flex items-center justify-between px-4 py-3 text-xs uppercase tracking-wider rounded-xl font-bold bg-[var(--gold)] text-black hover:bg-white transition-all shadow-sm mb-1 shrink-0"
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck size={15} /> {t("account.dashboard.adminConsole", "Admin Console")}
                </span>
                <span className="text-[10px]">➔</span>
              </Link>
            )}

            {(["profile", "orders", "addresses", "wallet"] as TabType[])
              .filter((tab) => tab !== "wallet" || walletConfig.enabled)
              .map((tab) => (
              <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={tabClass(tab)}>
                {tab === "profile" && <UserIcon size={14} />}
                {tab === "orders" && <Package size={14} />}
                {tab === "addresses" && <MapPin size={14} />}
                {tab === "wallet" && <Wallet size={14} />}
                {tab === "profile"
                  ? t("account.dashboard.tabProfile", "My Profile")
                  : tab === "orders"
                  ? t("account.dashboard.tabOrders", "Orders & Tracking")
                  : tab === "addresses"
                  ? t("account.dashboard.tabAddresses", "Address Book")
                  : t("account.dashboard.tabWallet", "{store} Wallet").replace("{store}", storeName)}
              </button>
            ))}
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-3 px-4 py-3 text-xs uppercase tracking-wider rounded-xl text-red-500/80 hover:bg-red-500/5 hover:text-red-500 transition-all flex-shrink-0 mt-0 md:mt-6 cursor-pointer"
            >
              <LogOut size={14} /> {t("account.dashboard.logout", "Logout")}
            </button>
          </nav>

          {/* Active tab content */}
          <main className="md:col-span-9 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-sm">
            {activeTab === "profile" && (
              <ProfileTab profile={profile} setProfile={setProfile} />
            )}

            {activeTab === "orders" && (
              <OrdersTab
                orders={orders}
                products={products}
                currency={currency}
                defaultRecipientName={profile.name}
              />
            )}

            {activeTab === "addresses" && (
              <AddressesTab addresses={addresses} setAddresses={setAddresses} />
            )}

            {activeTab === "wallet" && (
              <WalletTab
                balance={balance}
                currency={currency}
                storeName={storeName}
                walletConfig={walletConfig}
                userEmail={profile.email}
                transactions={walletTransactions}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
