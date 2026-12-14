// __tests__/unit/trustBadges.test.ts
// Verifies the shared trust badge normalizer: items without a title are
// dropped, strings are trimmed and capped, icon names fall back to the
// shield glyph, non-http(s) logo URLs are cleared, and malformed input
// degrades to an empty list instead of throwing.

import { normalizeTrustBadges, TRUST_BADGE_LIMITS } from "@/lib/trust-badges";

describe("normalizeTrustBadges", () => {
  it("normalizes a well-formed JSON string into trimmed badge records", () => {
    const badges = normalizeTrustBadges(
      JSON.stringify([
        { id: "secure", iconName: "Lock", label: "  Secure SSL Checkout  ", description: " 256-bit ", customLogoUrl: " https://cdn.test/logo.svg " },
      ])
    );
    expect(badges).toHaveLength(1);
    expect(badges[0]).toEqual({
      id: "secure",
      iconName: "Lock",
      label: "Secure SSL Checkout",
      description: "256-bit",
      customLogoUrl: "https://cdn.test/logo.svg",
    });
  });

  it("accepts an already-parsed array without a double parse", () => {
    const badges = normalizeTrustBadges([{ iconName: "Truck", label: "Worldwide Delivery" }]);
    expect(badges).toHaveLength(1);
    expect(badges[0].label).toBe("Worldwide Delivery");
  });

  it("drops items without a usable title", () => {
    const badges = normalizeTrustBadges([
      { iconName: "Lock", label: "   " },
      { iconName: "Lock" },
      { label: 42 },
      null,
      "not-an-object",
      { label: "Keep Me" },
    ]);
    expect(badges).toHaveLength(1);
    expect(badges[0].label).toBe("Keep Me");
  });

  it("falls back to the shield icon and generated ids for incomplete items", () => {
    const badges = normalizeTrustBadges([{ label: "No Icon" }, { label: "Also No Icon" }]);
    expect(badges[0].iconName).toBe("ShieldCheck");
    expect(badges[1].iconName).toBe("ShieldCheck");
    expect(badges[0].id).not.toBe(badges[1].id);
    expect(badges[0].id).toMatch(/^tb-1-/);
  });

  it("clears logo URLs that are not full http(s) URLs", () => {
    const badges = normalizeTrustBadges([
      { label: "Bad", customLogoUrl: "javascript:alert(1)" },
      { label: "Relative", customLogoUrl: "/images/logo.svg" },
    ]);
    expect(badges[0].customLogoUrl).toBe("");
    expect(badges[1].customLogoUrl).toBe("");
  });

  it("caps label, description and logo URL lengths", () => {
    const long = "x".repeat(5000);
    const badges = normalizeTrustBadges([{ label: long, description: long, customLogoUrl: `https://cdn.test/${long}` }]);
    expect(badges[0].label.length).toBe(TRUST_BADGE_LIMITS.label);
    expect(badges[0].description.length).toBe(TRUST_BADGE_LIMITS.description);
    expect(badges[0].customLogoUrl.length).toBe(TRUST_BADGE_LIMITS.customLogoUrl);
  });

  it("returns an empty list for malformed or empty input", () => {
    expect(normalizeTrustBadges("")).toEqual([]);
    expect(normalizeTrustBadges("{not-json")).toEqual([]);
    expect(normalizeTrustBadges([])).toEqual([]);
    expect(normalizeTrustBadges({ label: "Not An Array" })).toEqual([]);
    expect(normalizeTrustBadges(null)).toEqual([]);
    expect(normalizeTrustBadges(undefined)).toEqual([]);
  });
});
