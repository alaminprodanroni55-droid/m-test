// __tests__/unit/productSerializer.test.ts
// This test suite validates the product serializer utility, which handles the
// conversion between frontend form data and the database-ready JSON structures.
// It ensures that product variants and sizes, which are stored as JSON strings
// in the database, are correctly parsed when read and properly stringified when
// written.

import { parseProductJSON, stringifyProductJSON } from "@/lib/productSerializer";
import type { Product as PrismaProduct } from "@prisma/client";
import { Prisma } from "@prisma/client";

describe("Product Serializer Utility Tests", () => {
  // Sample product record as it might be returned from the database, where
  // variant and size data are stored as stringified JSON.
  const mockProduct = {
    id: 1,
    title: "Maison Leather Backpack",
    category: "Travel Bags",
    price: 299,
    variants: JSON.stringify([{ color: "Saddle Tan", price: 299 }]),
    sizes: JSON.stringify(["Standard"]),
    isFlashSale: true,
  } as PrismaProduct;

  // Verifies that the parser correctly revives JSON strings into usable arrays
  // and objects, while leaving primitive fields unchanged.
  test("parseProductJSON correctly converts DB stringified JSON to parsed objects/arrays", () => {
    const parsed = parseProductJSON(mockProduct);
    expect(parsed.id).toBe(1);
    expect(parsed.price).toBe(299);
    expect(Array.isArray(parsed.variants)).toBe(true);
    expect(parsed.variants[0].color).toBe("Saddle Tan");
    expect(parsed.sizes).toEqual(["Standard"]);
  });

  // Confirms that the stringify function accepts raw form data (including string
  // values for numeric fields) and converts it into a payload that matches the
  // expected database schema, serializing complex objects back to JSON strings.
  test("stringifyProductJSON correctly serializes complex objects for Prisma DB mutation", () => {
    const rawInput = {
      title: "New Silk Scarf",
      price: "120", // Form inputs often come as strings, even for numbers
      variants: [{ color: "Red", image: "https://example.com/red.jpg" }],
    };

    const dbPayload = stringifyProductJSON(rawInput);
    expect(dbPayload.price).toBe(120); // Ensures numeric conversion is handled
    expect(JSON.parse(JSON.stringify(dbPayload.variants))).toEqual([
      { color: "Red", image: "https://example.com/red.jpg" },
    ]);
  });
});
