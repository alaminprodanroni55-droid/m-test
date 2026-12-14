// __tests__/unit/headerNav.test.ts
// Unit tests for the shared header nav sanitizer used by the settings API
// route, the admin nav tab, and the storefront header.

import { isValidNavHref, sanitizeHeaderNav } from "@/lib/header-nav";

describe("isValidNavHref", () => {
  it("accepts relative routes, anchors, and http(s) URLs", () => {
    expect(isValidNavHref("/about")).toBe(true);
    expect(isValidNavHref("/shop/watches")).toBe(true);
    expect(isValidNavHref("#main-content")).toBe(true);
    expect(isValidNavHref("https://example.com")).toBe(true);
    expect(isValidNavHref("http://example.com/x")).toBe(true);
  });

  it("rejects unsafe or empty schemes", () => {
    expect(isValidNavHref("javascript:alert(1)")).toBe(false);
    expect(isValidNavHref("data:text/html;base64,AAA")).toBe(false);
    expect(isValidNavHref("//evil.example.com")).toBe(false);
    expect(isValidNavHref("")).toBe(false);
    expect(isValidNavHref("   ")).toBe(false);
  });

  it("rejects non-strings and oversized hrefs", () => {
    expect(isValidNavHref(42)).toBe(false);
    expect(isValidNavHref(null)).toBe(false);
    expect(isValidNavHref("/" + "a".repeat(500))).toBe(false);
  });
});

describe("sanitizeHeaderNav", () => {
  it("returns an empty array for non-array input", () => {
    expect(sanitizeHeaderNav(null)).toEqual([]);
    expect(sanitizeHeaderNav({ a: 1 })).toEqual([]);
    expect(sanitizeHeaderNav("nope")).toEqual([]);
  });

  it("preserves an explicit empty array", () => {
    expect(sanitizeHeaderNav([])).toEqual([]);
  });

  it("keeps valid links with trimmed values and boolean coercion", () => {
    expect(
      sanitizeHeaderNav([{ id: "nav-1", label: "  Our Story  ", href: " /about ", openInNewTab: 1 }])
    ).toEqual([{ id: "nav-1", label: "Our Story", href: "/about", openInNewTab: false }]);
  });

  it("drops links with invalid labels or unsafe hrefs", () => {
    const result = sanitizeHeaderNav([
      { label: "", href: "/about" },
      { label: "No href" },
      { label: "Script", href: "javascript:alert(1)" },
      { label: "Protocol relative", href: "//evil.com" },
      { label: 42, href: "/about" },
      null,
      7,
      { label: "Valid", href: "/contact" },
    ]);

    expect(result).toEqual([{ label: "Valid", href: "/contact", openInNewTab: false }]);
  });

  it("drops oversized labels and hrefs", () => {
    const result = sanitizeHeaderNav([
      { label: "x".repeat(101), href: "/about" },
      { label: "Long href", href: "/" + "a".repeat(500) },
      { label: "Fine", href: "/faq" },
    ]);

    expect(result).toEqual([{ label: "Fine", href: "/faq", openInNewTab: false }]);
  });

  it("cleans sub-links and drops empty children", () => {
    const result = sanitizeHeaderNav([
      {
        label: "Shop",
        href: "/shop",
        children: [
          { label: "Watches", href: "/shop/watches", openInNewTab: true },
          { label: "Bad", href: "javascript:x" },
          { label: "" },
        ],
      },
      { label: "Plain", href: "/plain" },
    ]);

    expect(result[0].children).toEqual([
      { label: "Watches", href: "/shop/watches", openInNewTab: true },
    ]);
    expect(result[1].children).toBeUndefined();
  });

  it("caps links at 20 and children at 12", () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ label: `L${i}`, href: `/l${i}` }));
    expect(sanitizeHeaderNav(many)).toHaveLength(20);

    const manyChildren = {
      label: "Shop",
      href: "/shop",
      children: Array.from({ length: 20 }, (_, i) => ({ label: `S${i}`, href: `/s${i}` })),
    };
    expect(sanitizeHeaderNav([manyChildren])[0].children).toHaveLength(12);
  });
});
