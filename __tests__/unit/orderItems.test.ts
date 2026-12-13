// __tests__/unit/orderItems.test.ts
// Unit tests for the shared order-item attribution helpers in
// lib/order-items.ts: quantity parsing and longest-first category matching.

import { parseItemQuantity, resolveItemCategory } from "@/lib/order-items";

const catalog = [
  { title: "Rose", category: "Florals" },
  { title: "Rose Gold Watch", category: "Timepieces" },
  { title: "Ivory Silk Saree", category: "Sarees" },
];

describe("parseItemQuantity", () => {
  it("parses the ×N quantity marker", () => {
    expect(parseItemQuantity("Rose ×3")).toBe(3);
    expect(parseItemQuantity("Rose × 12")).toBe(12);
  });

  it("defaults to 1 when the marker is missing or invalid", () => {
    expect(parseItemQuantity("Rose")).toBe(1);
    expect(parseItemQuantity("Rose ×0")).toBe(1);
    expect(parseItemQuantity("Rose ×-4")).toBe(1);
  });
});

describe("resolveItemCategory", () => {
  it("prefers the longest matching title so substrings cannot steal the match", () => {
    expect(resolveItemCategory("Rose Gold Watch (Gold) ×1", catalog)).toBe("Timepieces");
    expect(resolveItemCategory("Rose ×2", catalog)).toBe("Florals");
  });

  it("matches exact titles before containment", () => {
    expect(resolveItemCategory("Ivory Silk Saree", catalog)).toBe("Sarees");
  });

  it("ignores variant parentheses and quantity markers while matching", () => {
    expect(resolveItemCategory("Ivory Silk Saree (Ivory · Free Size) ×4", catalog)).toBe("Sarees");
  });

  it("is case-insensitive and whitespace tolerant", () => {
    expect(resolveItemCategory("  rose gold watch  ×1", catalog)).toBe("Timepieces");
  });

  it("falls back to General Reserve for unknown items", () => {
    expect(resolveItemCategory("Mystery Bundle ×2", catalog)).toBe("General Reserve");
    expect(resolveItemCategory("", catalog)).toBe("General Reserve");
  });

  it("falls back to General Reserve for an empty catalog", () => {
    expect(resolveItemCategory("Rose ×2", [])).toBe("General Reserve");
  });
});
