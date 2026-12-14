// __tests__/unit/homepageLayout.test.ts
// Unit tests for the shared homepage layout sanitizer used by the
// homepage-sections API route and the admin layout builder hook.

import { sanitizeHomepageLayout } from "@/lib/homepage-layout";
import { DEFAULT_HOMEPAGE_SECTIONS } from "@/lib/constants";

describe("sanitizeHomepageLayout", () => {
  it("returns a copy of the defaults for non-array input", () => {
    expect(sanitizeHomepageLayout(null)).toEqual(DEFAULT_HOMEPAGE_SECTIONS);
    expect(sanitizeHomepageLayout("garbage")).toEqual(DEFAULT_HOMEPAGE_SECTIONS);
    expect(sanitizeHomepageLayout({ id: "hero_slider" })).toEqual(DEFAULT_HOMEPAGE_SECTIONS);
  });

  it("keeps the saved order for known sections", () => {
    const result = sanitizeHomepageLayout([
      { id: "newsletter", label: "VIP Circle Newsletter", enabled: false },
      { id: "hero_slider", label: "Hero Banner & Video Slider", enabled: true },
    ]);

    expect(result.map((s) => s.id).slice(0, 2)).toEqual(["newsletter", "hero_slider"]);
    expect(result.find((s) => s.id === "newsletter")?.enabled).toBe(false);
  });

  it("drops unknown and duplicate ids", () => {
    const result = sanitizeHomepageLayout([
      { id: "made_up_section", label: "Ghost", enabled: true },
      { id: "hero_slider", label: "Hero", enabled: true },
      { id: "hero_slider", label: "Hero Again", enabled: false },
    ]);

    expect(result.filter((s) => s.id === "hero_slider")).toHaveLength(1);
    expect(result.find((s) => s.id === "made_up_section")).toBeUndefined();
  });

  it("appends default sections missing from the saved layout", () => {
    const result = sanitizeHomepageLayout([
      { id: "hero_slider", label: "Hero Banner & Video Slider", enabled: true },
    ]);

    expect(result.some((s) => s.id === "newsletter")).toBe(true);
    expect(result).toHaveLength(DEFAULT_HOMEPAGE_SECTIONS.length);
    expect(result.find((s) => s.id === "newsletter")?.enabled).toBe(true);
  });

  it("falls back to the default label for invalid or oversized labels", () => {
    const hero = DEFAULT_HOMEPAGE_SECTIONS[0];
    const result = sanitizeHomepageLayout([
      { id: "hero_slider", label: "", enabled: true },
      { id: "press_logos", label: "x".repeat(121), enabled: true },
    ]);

    expect(result.find((s) => s.id === "hero_slider")?.label).toBe(hero.label);
    expect(result.find((s) => s.id === "press_logos")?.label).toBe(
      DEFAULT_HOMEPAGE_SECTIONS.find((s) => s.id === "press_logos")!.label
    );
  });

  it("trims valid labels and falls back for non-boolean enabled flags", () => {
    const result = sanitizeHomepageLayout([
      { id: "hero_slider", label: "  Custom Hero  ", enabled: "yes" },
    ]);

    expect(result.find((s) => s.id === "hero_slider")?.label).toBe("Custom Hero");
    expect(result.find((s) => s.id === "hero_slider")?.enabled).toBe(true);
  });

  it("skips non-object entries", () => {
    const result = sanitizeHomepageLayout([null, 42, "hero_slider", { id: "faq", label: "FAQ", enabled: false }]);

    expect(result.find((s) => s.id === "faq")?.enabled).toBe(false);
    expect(result).toHaveLength(DEFAULT_HOMEPAGE_SECTIONS.length);
  });
});
