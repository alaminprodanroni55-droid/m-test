// lib/demo-guard.ts
// Demo-mode account protection. On demo deployments (DEMO_MODE=true) the
// seeded demo accounts are the backbone of the one-click login flow and the
// documented fallback credentials, so visitors must not be able to change
// their passwords, suspend them, or delete them. Every guard below is a no-op
// when DEMO_MODE is not "true", so buyer production deployments are unaffected.

// Demo mode is hard-disabled in production builds unless an explicit override
// is set, so one accidental DEMO_MODE=true on a live store can never open the
// passwordless demo login.
export function isDemoModeConfigured(): boolean {
  return process.env.DEMO_MODE === "true";
}

export const DEMO_MODE_ENABLED =
  isDemoModeConfigured() &&
  (process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_IN_PRODUCTION === "true");

// Resolved lazily so tests can vary the env between runs.
export function getDemoAccountEmails(): string[] {
  if (!DEMO_MODE_ENABLED) return [];
  return [
    (process.env.DEMO_ADMIN_EMAIL?.trim() || "admin@maison-demo.com").toLowerCase(),
    (process.env.DEMO_CUSTOMER_EMAIL?.trim() || "customer@maison-demo.com").toLowerCase(),
  ];
}

export function isDemoAccountEmail(email: string | null | undefined): boolean {
  if (!DEMO_MODE_ENABLED || !email) return false;
  return getDemoAccountEmails().includes(email.trim().toLowerCase());
}

export const DEMO_ACCOUNT_PROTECTED_MESSAGE =
  "This demo account is protected in demo mode. Create a personal account to explore password and profile security features.";
