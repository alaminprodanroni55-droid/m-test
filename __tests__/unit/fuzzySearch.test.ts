// __tests__/unit/fuzzySearch.test.ts
// Verifies the zero-dependency fuzzy search engine: Levenshtein distance,
// relevance scoring tiers and product search ranking/limiting behaviour.

import { levenshteinDistance, fuzzyMatchScore, searchProductsFuzzy } from "@/lib/fuzzySearch";

describe("levenshteinDistance", () => {
  it("returns 0 for identical strings", () => {
    expect(levenshteinDistance("kashmir", "kashmir")).toBe(0);
  });

  it("returns the full length when one side is empty", () => {
    expect(levenshteinDistance("", "silk")).toBe(4);
    expect(levenshteinDistance("silk", "")).toBe(4);
  });

  it("counts single edits", () => {
    expect(levenshteinDistance("silk", "sil")).toBe(1);
    expect(levenshteinDistance("kitten", "sitting")).toBe(3);
  });
});

describe("fuzzyMatchScore", () => {
  it("scores 100 for an exact match", () => {
    expect(fuzzyMatchScore("Cashmere Wrap", "Cashmere Wrap")).toBe(100);
  });

  it("scores a substring bonus scaled by coverage", () => {
    expect(fuzzyMatchScore("cash", "cashmere wrap")).toBe(80 + (4 / 13) * 15);
  });

  it("returns 0 for empty query or target", () => {
    expect(fuzzyMatchScore("", "wrap")).toBe(0);
    expect(fuzzyMatchScore("wrap", "  ")).toBe(0);
  });

  it("tolerates single-letter typos through similarity scoring", () => {
    expect(fuzzyMatchScore("silk", "sillk")).toBeGreaterThan(0);
  });

  it("returns 0 when no target word crosses the similarity floor", () => {
    expect(fuzzyMatchScore("zzzz", "xxxx yyyy")).toBe(0);
  });

  it("averages word-level scores across multi-word queries", () => {
    expect(fuzzyMatchScore("silk wrap", "silk wrap")).toBe(100);
  });
});

describe("searchProductsFuzzy", () => {
  const products = [
    { title: "Cashmere Wrap", category: "Outerwear", sku: "CW-001", details: "Handwoven ivory" },
    { title: "Leather Cardholder", category: "Accessories", sku: "LC-002", details: "Full-grain" },
    { title: "Silk Scarf", category: "Accessories", sku: null, details: null },
  ];

  it("returns an empty array for blank queries", () => {
    expect(searchProductsFuzzy(products, "")).toEqual([]);
    expect(searchProductsFuzzy(products, "   ")).toEqual([]);
  });

  it("ranks title matches above weak retail matches and respects the limit", () => {
    const results = searchProductsFuzzy(products, "cashmere", 2);
    expect(results[0].title).toBe("Cashmere Wrap");
    expect(results.length).toBeLessThanOrEqual(2);
  });

  it("excludes products below the relevance threshold", () => {
    expect(searchProductsFuzzy(products, "zzzzqqq", 5)).toEqual([]);
  });

  it("matches against SKU as a weighted field", () => {
    const results = searchProductsFuzzy(products, "CW-001", 5);
    expect(results.map((p) => p.title)).toContain("Cashmere Wrap");
  });
});
