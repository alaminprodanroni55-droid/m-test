// __tests__/unit/richBlockTranslations.test.ts
// Covers the editorial block translation helpers used by the journal post
// content override: parsing serialized block arrays, rejecting plain bodies
// and malformed payloads, and freezing media blocks during translation.

import {
  parseRichBlocks,
  toRichBlocks,
  toCustomTabs,
  localizeRichDetailBlocks,
  localizeProductTabs,
  cloneBaseBlocks,
  cloneBaseTabs,
  translateBlockText,
  translateTabText,
} from "@/lib/richBlockTranslations";
import type { RichDetailBlock } from "@/types/ecommerce";

const baseBlocks: RichDetailBlock[] = [
  { type: "title", content: "The Making of a Signature Piece" },
  { type: "paragraph", content: "Every MAISON garment begins with raw silk." },
  { type: "bullet", content: "", bullets: ["Hand-finished seams", "Natural dyes"] },
  { type: "warning", content: "Craftsmanship is patience made visible." },
  { type: "image", content: "/media/atelier.jpg" },
];

describe("parseRichBlocks", () => {
  it("parses a valid serialized block array", () => {
    const parsed = parseRichBlocks(JSON.stringify(baseBlocks));
    expect(parsed).not.toBeNull();
    expect(parsed).toHaveLength(5);
    expect(parsed![0].type).toBe("title");
    expect(parsed![4].content).toBe("/media/atelier.jpg");
  });

  it("returns null for plain-text article bodies", () => {
    expect(parseRichBlocks("A plain article body with no blocks.")).toBeNull();
    expect(parseRichBlocks("")).toBeNull();
    expect(parseRichBlocks(null)).toBeNull();
    expect(parseRichBlocks(undefined)).toBeNull();
  });

  it("returns null for malformed or wrongly-typed payloads", () => {
    expect(parseRichBlocks("[not json")).toBeNull();
    expect(parseRichBlocks('{"type":"paragraph"}')).toBeNull();
    expect(parseRichBlocks("[]")).toBeNull();
    expect(parseRichBlocks('[{"type":"unknown","content":"x"}]')).toBeNull();
    expect(parseRichBlocks('[{"type":"paragraph","content":42}]')).toBeNull();
    expect(parseRichBlocks('[{"type":"bullet","content":"","bullets":"nope"}]')).toBeNull();
  });
});

describe("cloneBaseBlocks", () => {
  it("deep-copies blocks without sharing bullet arrays", () => {
    const clone = cloneBaseBlocks(baseBlocks);
    expect(clone).toEqual(baseBlocks);
    clone[2].bullets![0] = "mutated";
    expect(baseBlocks[2].bullets![0]).toBe("Hand-finished seams");
  });
});

describe("product tabs helpers", () => {
  const baseTabs = [
    { title: "Shipping & Returns", content: "Free worldwide shipping on orders above $500." },
    { title: "Custom Tailoring", content: "Book an in-store fitting with our ateliers." },
  ];

  it("parses serialized and structured tab arrays", () => {
    expect(toCustomTabs(baseTabs)).toEqual(baseTabs);
    expect(toCustomTabs(JSON.stringify(baseTabs))).toEqual(baseTabs);
    expect(toCustomTabs(null)).toBeNull();
    expect(toCustomTabs("[]")).toBeNull();
    expect(toCustomTabs('[{"title":"X","content":42}]')).toBeNull();
    expect(toCustomTabs("[{\"title\":\"X\"}]")).toBeNull();
  });

  it("resolves localized tabs with base fallback", () => {
    const translated = [
      { title: "\u09b6\u09bf\u09aa\u09bf\u0982 \u0993 \u09b0\u09bf\u099f\u09be\u09b0\u09cd\u09a8", content: "\u09ab\u09cd\u09b0\u09bf \u09b6\u09bf\u09aa\u09bf\u0982\u0964" },
      { title: "\u0995\u09be\u09b8\u09cd\u099f\u09ae \u099f\u09c7\u0987\u09b2\u09b0\u09bf\u0982", content: "\u0987\u09a8-\u09b8\u09cd\u099f\u09cb\u09b0 \u09ab\u09bf\u099f\u09bf\u0982\u0964" },
    ];
    const product = { tabs: baseTabs, translations: { bn: { tabs: JSON.stringify(translated) } } };
    expect(localizeProductTabs(product, "bn", product.tabs)).toEqual(translated);
    expect(localizeProductTabs(product, "en", product.tabs)).toEqual(baseTabs);
  });

  it("falls back on malformed or missing tab overrides", () => {
    const product = { tabs: baseTabs, translations: { bn: { tabs: "[not json" } } };
    expect(localizeProductTabs(product, "bn", product.tabs)).toEqual(baseTabs);
    expect(localizeProductTabs({ tabs: null }, "bn", null)).toEqual([]);
  });

  it("clones tabs without sharing references and translates tab text", () => {
    const clone = cloneBaseTabs(baseTabs);
    expect(clone).toEqual(baseTabs);
    clone[0].title = "mutated";
    expect(baseTabs[0].title).toBe("Shipping & Returns");
    expect(translateTabText(baseTabs[0], "\u09b6\u09bf\u09aa\u09bf\u0982", "\u09ab\u09cd\u09b0\u09bf \u09b6\u09bf\u09aa\u09bf\u0982")).toEqual({
      title: "\u09b6\u09bf\u09aa\u09bf\u0982",
      content: "\u09ab\u09cd\u09b0\u09bf \u09b6\u09bf\u09aa\u09bf\u0982",
    });
  });
});

describe("localizeRichDetailBlocks", () => {
  it("returns base blocks for English and missing entries", () => {
    expect(localizeRichDetailBlocks({}, "en", baseBlocks)).toEqual(baseBlocks);
    expect(localizeRichDetailBlocks({ translations: { bn: {} } }, "bn", baseBlocks)).toEqual(baseBlocks);
    expect(localizeRichDetailBlocks({}, "bn", null)).toBeNull();
  });

  it("resolves the serialized block override per language", () => {
    const translated = [
      { type: "paragraph", content: "\u09aa\u09cd\u09b0\u09bf\u09ae\u09bf\u09df\u09be\u09ae \u09b8\u09cd\u09aa\u09c7\u0995\u0964" },
      { type: "image", content: "/media/spec.jpg" },
    ];
    const product = { richDetails: baseBlocks, translations: { bn: { richDetails: JSON.stringify(translated) } } };
    expect(localizeRichDetailBlocks(product, "bn", baseBlocks)).toEqual(translated);
    expect(toRichBlocks(product.richDetails)).toEqual(baseBlocks);
  });

  it("falls back when the override is malformed", () => {
    const product = { richDetails: baseBlocks, translations: { bn: { richDetails: "[broken" } } };
    expect(localizeRichDetailBlocks(product, "bn", baseBlocks)).toEqual(baseBlocks);
  });
});

describe("translateBlockText", () => {
  it("replaces display text of text blocks", () => {
    const result = translateBlockText(baseBlocks[1], "প্রতিটি MAISON পোশাক কাঁচা সিল্ক দিয়ে শুরু।", undefined);
    expect(result.content).toBe("প্রতিটি MAISON পোশাক কাঁচা সিল্ক দিয়ে শুরু।");
    expect(result.type).toBe("paragraph");
  });

  it("replaces bullets on bullet blocks while keeping the block type", () => {
    const result = translateBlockText(baseBlocks[2], "", ["হাতে সেলাই করা সিম", "প্রাকৃতিক রং"]);
    expect(result.bullets).toEqual(["হাতে সেলাই করা সিম", "প্রাকৃতিক রং"]);
  });

  it("freezes media blocks so shared image URLs never change per language", () => {
    const result = translateBlockText(baseBlocks[4], "https://evil.example/override.jpg", undefined);
    expect(result.content).toBe("/media/atelier.jpg");
  });

  it("serializes a fully translated article back into a renderable block body", () => {
    const translated = baseBlocks.map((block, i) =>
      block.type === "paragraph"
        ? translateBlockText(block, "বাংলা অনুচ্ছেদ", undefined)
        : baseBlocks[i]
    );
    const serialized = JSON.stringify(translated);
    expect(parseRichBlocks(serialized)).toEqual(translated);
  });
});
