// lib/emailI18n.ts
//
// Resolves transactional email copy through the admin-managed UI string
// overrides (UI Strings tab, "email" section). Emails have no recipient
// language session, so they resolve with the "en" dictionary: an admin can
// reword the English copy globally, and the {placeholder} tokens stay
// interpolable via the returned helper.

import {
  parseUiStringOverrides,
  resolveUiString,
  type UiStringOverrides,
} from "@/lib/ui-strings";

export type EmailStringResolver = (
  key: string,
  fallback: string,
  vars?: Record<string, string | number>
) => string;

export function createEmailStringResolver(overridesRaw: unknown): EmailStringResolver {
  const overrides: UiStringOverrides = parseUiStringOverrides(overridesRaw);

  return (key, fallback, vars) => {
    let value = resolveUiString(overrides, "en", key, fallback);
    if (vars) {
      for (const [name, replacement] of Object.entries(vars)) {
        value = value.split(`{${name}}`).join(String(replacement));
      }
    }
    return value;
  };
}
