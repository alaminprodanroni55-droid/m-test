// __tests__/unit/defaultLocale.test.ts
import { LANGUAGES, resolveDefaultLanguage } from "@/context/LanguageContext";

describe("resolveDefaultLanguage", () => {
  const original = process.env.NEXT_PUBLIC_DEFAULT_LOCALE;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.NEXT_PUBLIC_DEFAULT_LOCALE;
    } else {
      process.env.NEXT_PUBLIC_DEFAULT_LOCALE = original;
    }
  });

  it("defaults to English when the env var is unset", () => {
    delete process.env.NEXT_PUBLIC_DEFAULT_LOCALE;
    expect(resolveDefaultLanguage()).toBe("en");
  });

  it("honours a configured, supported locale", () => {
    process.env.NEXT_PUBLIC_DEFAULT_LOCALE = "bn";
    expect(resolveDefaultLanguage()).toBe("bn");
    process.env.NEXT_PUBLIC_DEFAULT_LOCALE = "ar";
    expect(resolveDefaultLanguage()).toBe("ar");
  });
});
