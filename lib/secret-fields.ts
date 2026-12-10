// lib/secret-fields.ts
// Single declarative table of the admin-configurable secret fields, shared by
// the admin settings UI (which omits masked/empty values from save payloads)
// and the settings API route (which encrypts incoming values before they touch
// the database). Adding a new secret only requires touching this table.

export const SECRET_FIELDS = {
  emailConfig: ["resendApiKey", "smtpPassword"],
  paymentConfig: ["stripeSecretKey", "stripeWebhookSecret"],
  telegramConfig: ["botToken"],
  googleAuthConfig: ["googleClientSecret"],
} as const;

export type SecretSection = keyof typeof SECRET_FIELDS;

export function isMaskedSecret(value: unknown): boolean {
  return typeof value === "string" && value.startsWith("\u2022\u2022\u2022\u2022");
}

// Returns only the secret fields that hold a fresh, non-masked value, so the
// spread can be merged into a section payload without wiping stored secrets
// that the masked UI simply did not echo back.
export function pickSecretFields<S extends SecretSection>(
  section: S,
  values: unknown
): Partial<Record<(typeof SECRET_FIELDS)[S][number], string>> {
  const source = (values || {}) as Record<string, unknown>;
  const picked: Record<string, string> = {};
  for (const field of SECRET_FIELDS[section]) {
    const raw = source[field];
    if (typeof raw === "string" && raw.trim() && !isMaskedSecret(raw)) {
      picked[field] = raw;
    }
  }
  return picked as Partial<Record<(typeof SECRET_FIELDS)[S][number], string>>;
}
