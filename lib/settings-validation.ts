// lib/settings-validation.ts
// Shared validation helpers for the admin General Settings form. Every check
// is optional-field friendly: an empty value is allowed (the API treats empty
// as "clear the field"), but a filled value must be well-formed so a typo can
// never silently reach the storefront.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[\d\s\-()]{6,20}$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

export function isValidPhone(value: string): boolean {
  return PHONE_PATTERN.test(value.trim());
}

// GA4 measurement IDs look like G-XXXXXXXXXX (upper-case alphanumeric suffix).
export function isValidGa4Id(value: string): boolean {
  return /^G-[A-Z0-9]{4,12}$/.test(value.trim());
}

// GTM container IDs look like GTM-XXXXXXX (upper-case alphanumeric suffix).
export function isValidGtmContainerId(value: string): boolean {
  return /^GTM-[A-Z0-9]{4,12}$/.test(value.trim());
}

// Meta pixel IDs are purely numeric (typically 15-16 digits).
export function isValidFbPixelId(value: string): boolean {
  return /^\d{10,20}$/.test(value.trim());
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return (url.protocol === "http:" || url.protocol === "https:") && url.hostname.length > 0;
  } catch {
    return false;
  }
}

// Parses a settings JSON blob (string or object) into a plain object;
// returns an empty object for empty, malformed or non-object values instead
// of throwing, so building a save payload can never crash the form.
export function safeParseSettingsObject(raw: unknown): Record<string, unknown> {
  let value: unknown = raw;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return {};
    try {
      value = JSON.parse(trimmed);
    } catch {
      return {};
    }
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
}

interface GeneralSettingsInput {
  supportEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  socialLinksConfig: string;
}

// Validates the free-form identity fields of the General Settings form.
// Returns human-readable error messages; an empty array means the form may
// be submitted.
export function validateGeneralSettings(input: GeneralSettingsInput): string[] {
  const errors: string[] = [];

  const email = input.supportEmail.trim();
  if (email && !isValidEmail(email)) {
    errors.push("Store support email is not a valid email address.");
  }

  const phone = input.contactPhone.trim();
  if (phone && !isValidPhone(phone)) {
    errors.push("Store official phone contains invalid characters.");
  }

  const whatsapp = (input.whatsappNumber || "").trim();
  if (whatsapp && !isValidPhone(whatsapp)) {
    errors.push("WhatsApp number contains invalid characters.");
  }

  let socialList: unknown = [];
  try {
    socialList = input.socialLinksConfig ? JSON.parse(input.socialLinksConfig) : [];
  } catch {
    return [...errors, "Social links config is not valid JSON."];
  }
  if (!Array.isArray(socialList)) {
    return [...errors, "Social links config must be a list."];
  }
  const hasBadUrl = socialList.some((item) => {
    const url = typeof (item as { url?: unknown })?.url === "string" ? (item as { url: string }).url.trim() : "";
    return url.length > 0 && !isValidHttpUrl(url);
  });
  if (hasBadUrl) {
    errors.push("Every social link must be a full http(s):// URL.");
  }

  return errors;
}
