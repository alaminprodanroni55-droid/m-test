// __tests__/unit/settingsValidation.test.ts
// Verifies the shared General Settings validation helpers: optional fields
// stay optional, filled values must be well-formed, and malformed JSON blobs
// never throw out of the validator.

import {
  isValidEmail,
  isValidFbPixelId,
  isValidGa4Id,
  isValidGtmContainerId,
  isValidHttpUrl,
  isValidPhone,
  safeParseSettingsObject,
  validateGeneralSettings,
} from "@/lib/settings-validation";

describe("settings validation", () => {
  describe("isValidEmail", () => {
    it("accepts ordinary email addresses", () => {
      expect(isValidEmail("support@maison.com")).toBe(true);
      expect(isValidEmail("  concierge@atelier.co.uk  ")).toBe(true);
    });

    it("rejects malformed addresses", () => {
      expect(isValidEmail("not-an-email")).toBe(false);
      expect(isValidEmail("missing@tld")).toBe(false);
      expect(isValidEmail("double@@at.com")).toBe(false);
    });

    it("rejects empty values", () => {
      expect(isValidEmail("")).toBe(false);
    });
  });

  describe("isValidPhone", () => {
    it("accepts international formats with allowed characters", () => {
      expect(isValidPhone("+880 1700-000000")).toBe(true);
      expect(isValidPhone("+1 (212) 555-0192")).toBe(true);
      expect(isValidPhone("01712345678")).toBe(true);
    });

    it("rejects letters or too-short values", () => {
      expect(isValidPhone("call-me")).toBe(false);
      expect(isValidPhone("+880")).toBe(false);
    });

    it("rejects empty values", () => {
      expect(isValidPhone("")).toBe(false);
    });
  });

  describe("isValidHttpUrl", () => {
    it("accepts full http(s) URLs with a hostname", () => {
      expect(isValidHttpUrl("https://instagram.com/maison")).toBe(true);
      expect(isValidHttpUrl("http://facebook.com")).toBe(true);
    });

    it("rejects scheme-less or host-less values", () => {
      expect(isValidHttpUrl("instagram.com/maison")).toBe(false);
      expect(isValidHttpUrl("https://")).toBe(false);
      expect(isValidHttpUrl("javascript:alert(1)")).toBe(false);
    });
  });

  describe("isValidGa4Id", () => {
    it("accepts standard G- prefixed measurement IDs", () => {
      expect(isValidGa4Id("G-1234567890")).toBe(true);
      expect(isValidGa4Id("  G-ABCDEF12  ")).toBe(true);
    });

    it("rejects missing prefix, wrong prefix or bad characters", () => {
      expect(isValidGa4Id("1234567890")).toBe(false);
      expect(isValidGa4Id("GTM-ABC123")).toBe(false);
      expect(isValidGa4Id("G-abc123")).toBe(false);
      expect(isValidGa4Id("G-AB;CD12")).toBe(false);
      expect(isValidGa4Id("")).toBe(false);
    });
  });

  describe("isValidGtmContainerId", () => {
    it("accepts standard GTM- prefixed container IDs", () => {
      expect(isValidGtmContainerId("GTM-N12345X")).toBe(true);
      expect(isValidGtmContainerId("  GTM-ABC123  ")).toBe(true);
    });

    it("rejects missing or wrong prefixes and bad characters", () => {
      expect(isValidGtmContainerId("G-1234567890")).toBe(false);
      expect(isValidGtmContainerId("N12345X")).toBe(false);
      expect(isValidGtmContainerId("GTM-abc12")).toBe(false);
      expect(isValidGtmContainerId("")).toBe(false);
    });
  });

  describe("isValidFbPixelId", () => {
    it("accepts numeric pixel IDs", () => {
      expect(isValidFbPixelId("123456789012345")).toBe(true);
      expect(isValidFbPixelId("  1234567890123456  ")).toBe(true);
    });

    it("rejects non-numeric or out-of-range values", () => {
      expect(isValidFbPixelId("G-1234567890")).toBe(false);
      expect(isValidFbPixelId("12345")).toBe(false);
      expect(isValidFbPixelId("1234-5678-9012")).toBe(false);
      expect(isValidFbPixelId("")).toBe(false);
    });
  });

  describe("safeParseSettingsObject", () => {
    it("parses object values and JSON strings", () => {
      expect(safeParseSettingsObject({ title: "x" })).toEqual({ title: "x" });
      expect(safeParseSettingsObject('{"title":"x"}')).toEqual({ title: "x" });
      expect(safeParseSettingsObject("  ")).toEqual({});
    });

    it("returns an empty object for malformed or non-object values instead of throwing", () => {
      expect(safeParseSettingsObject("{broken")).toEqual({});
      expect(safeParseSettingsObject([1, 2])).toEqual({});
      expect(safeParseSettingsObject(null)).toEqual({});
      expect(safeParseSettingsObject(undefined)).toEqual({});
    });
  });

  describe("validateGeneralSettings", () => {
    const validInput = {
      supportEmail: "support@maison.com",
      contactPhone: "+1 (212) 555-0192",
      whatsappNumber: "+880 1700-000000",
      socialLinksConfig: JSON.stringify([{ id: "soc-1", name: "Instagram", url: "https://instagram.com/maison", iconUrl: "" }]),
    };

    it("accepts a fully valid form and empty optional fields", () => {
      expect(validateGeneralSettings(validInput)).toEqual([]);
      expect(
        validateGeneralSettings({ supportEmail: "", contactPhone: "", whatsappNumber: "", socialLinksConfig: "" })
      ).toEqual([]);
    });

    it("flags a malformed support email", () => {
      const errors = validateGeneralSettings({ ...validInput, supportEmail: "nope" });
      expect(errors).toEqual(["Store support email is not a valid email address."]);
    });

    it("flags invalid phone and whatsapp values", () => {
      expect(validateGeneralSettings({ ...validInput, contactPhone: "call-me" })).toContain(
        "Store official phone contains invalid characters."
      );
      expect(validateGeneralSettings({ ...validInput, whatsappNumber: "wa!" })).toContain(
        "WhatsApp number contains invalid characters."
      );
    });

    it("flags malformed social links JSON and non-list values", () => {
      expect(validateGeneralSettings({ ...validInput, socialLinksConfig: "{broken" })).toContain(
        "Social links config is not valid JSON."
      );
      expect(validateGeneralSettings({ ...validInput, socialLinksConfig: '{"not":"a list"}' })).toContain(
        "Social links config must be a list."
      );
    });

    it("flags social entries whose url is not a full http(s) URL", () => {
      const errors = validateGeneralSettings({
        ...validInput,
        socialLinksConfig: JSON.stringify([{ id: "soc-1", name: "X", url: "instagram.com/maison", iconUrl: "" }]),
      });
      expect(errors).toContain("Every social link must be a full http(s):// URL.");
    });

    it("allows social entries with an empty url but reports earlier errors too", () => {
      const errors = validateGeneralSettings({
        supportEmail: "bad",
        contactPhone: "",
        whatsappNumber: "",
        socialLinksConfig: JSON.stringify([{ id: "soc-1", name: "X", url: "", iconUrl: "" }]),
      });
      expect(errors).toEqual(["Store support email is not a valid email address."]);
    });
  });
});
