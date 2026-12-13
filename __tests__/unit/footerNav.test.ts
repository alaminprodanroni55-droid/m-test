// __tests__/unit/footerNav.test.ts
// Unit tests for the shared footer-navigation helpers in lib/footer-nav.ts:
// shape normalization for legacy/garbage configs and the href scheme guard.

import { isSafeFooterHref, normalizeFooterNavColumns } from "@/lib/footer-nav";

describe("isSafeFooterHref", () => {
  it("allows relative routes, anchors, web URLs, and mail/tel schemes", () => {
    expect(isSafeFooterHref("/about")).toBe(true);
    expect(isSafeFooterHref("/shop?category=sneakers")).toBe(true);
    expect(isSafeFooterHref("#story")).toBe(true);
    expect(isSafeFooterHref("https://example.com")).toBe(true);
    expect(isSafeFooterHref("http://example.com/page")).toBe(true);
    expect(isSafeFooterHref("mailto:hi@example.com")).toBe(true);
    expect(isSafeFooterHref("tel:+880123456789")).toBe(true);
  });

  it("rejects script and unknown schemes plus empty values", () => {
    expect(isSafeFooterHref("javascript:alert(1)")).toBe(false);
    expect(isSafeFooterHref("data:text/html,hi")).toBe(false);
    expect(isSafeFooterHref("vbscript:msgbox")).toBe(false);
    expect(isSafeFooterHref("example.com")).toBe(false);
    expect(isSafeFooterHref("")).toBe(false);
    expect(isSafeFooterHref("   ")).toBe(false);
  });
});

describe("normalizeFooterNavColumns", () => {
  it("passes a well-formed config through with trimmed strings", () => {
    const normalized = normalizeFooterNavColumns([
      {
        title: "  Explore  ",
        links: [
          { label: " Our Story ", href: " /about ", openInNewTab: false },
          { label: "Journal", href: "/blog", openInNewTab: true },
        ],
      },
    ]);
    expect(normalized).toEqual([
      {
        title: "Explore",
        links: [
          { label: "Our Story", href: "/about" },
          { label: "Journal", href: "/blog", openInNewTab: true },
        ],
      },
    ]);
  });

  it("repairs legacy columns missing their links array", () => {
    const normalized = normalizeFooterNavColumns([{ title: "Explore" }]);
    expect(normalized).toEqual([{ title: "Explore", links: [] }]);
  });

  it("drops non-object entries, links with unsafe hrefs, and empty links", () => {
    const normalized = normalizeFooterNavColumns([
      "garbage",
      42,
      null,
      {
        title: "Explore",
        links: [
          { label: "Ok", href: "/about" },
          { label: "Evil", href: "javascript:alert(1)" },
          { label: "", href: "/about" },
          { label: "No href", href: "   " },
          "not-an-object",
        ],
      },
      { title: "", links: [] },
    ]);
    expect(normalized).toEqual([
      { title: "Explore", links: [{ label: "Ok", href: "/about" }] },
    ]);
  });

  it("caps field lengths and returns an empty array for non-array input", () => {
    const longTitle = "T".repeat(300);
    const [col] = normalizeFooterNavColumns([
      { title: longTitle, links: [{ label: "L", href: "/about" }] },
    ]);
    expect(col.title.length).toBe(120);

    expect(normalizeFooterNavColumns("not-an-array")).toEqual([]);
    expect(normalizeFooterNavColumns(null)).toEqual([]);
    expect(normalizeFooterNavColumns(undefined)).toEqual([]);
  });

  it("preserves an explicitly empty configuration", () => {
    expect(normalizeFooterNavColumns([])).toEqual([]);
  });
});
