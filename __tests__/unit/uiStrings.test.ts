import {
  flattenDictionary,
  parseUiStringOverrides,
  resolveUiString,
  mergeUiStringOverrides,
  UI_STRING_MAX_LENGTH,
} from "@/lib/ui-strings";

describe("flattenDictionary", () => {
  it("flattens nested dictionaries to dotted keys", () => {
    const dict = { a: { b: "hello", c: { d: "world" } }, e: "top" };
    expect(flattenDictionary(dict)).toEqual({
      "a.b": "hello",
      "a.c.d": "world",
      e: "top",
    });
  });

  it("skips non-string leaves and empty input", () => {
    expect(flattenDictionary({ a: 1, b: null, c: { d: undefined } })).toEqual({});
    expect(flattenDictionary("nope")).toEqual({});
    expect(flattenDictionary(null)).toEqual({});
  });
});

describe("parseUiStringOverrides", () => {
  it("parses a serialized blob and drops malformed entries", () => {
    const raw = JSON.stringify({
      bn: { "home.kicker": "ওভাররাইড", empty: "   " },
      ar: "not-an-object",
      "": { x: "no lang" },
    });
    expect(parseUiStringOverrides(raw)).toEqual({
      bn: { "home.kicker": "ওভাররাইড" },
    });
  });

  it("accepts an already-parsed object and rejects garbage", () => {
    expect(parseUiStringOverrides({ bn: { k: "v" } })).toEqual({ bn: { k: "v" } });
    expect(parseUiStringOverrides("not json")).toEqual({});
    expect(parseUiStringOverrides(null)).toEqual({});
    expect(parseUiStringOverrides(42)).toEqual({});
  });
});

describe("resolveUiString", () => {
  const overrides = { bn: { "cart.title": "ব্যাগ" } };

  it("returns the override when present", () => {
    expect(resolveUiString(overrides, "bn", "cart.title", "Cart")).toBe("ব্যাগ");
  });

  it("returns the fallback when no override exists", () => {
    expect(resolveUiString(overrides, "bn", "missing.key", "Cart")).toBe("Cart");
    expect(resolveUiString(overrides, "ar", "cart.title", "Cart")).toBe("Cart");
    expect(resolveUiString(overrides, null, "cart.title", "Cart")).toBe("Cart");
    expect(resolveUiString(overrides, "en", "cart.title", "Cart")).toBe("Cart");
  });
});

describe("mergeUiStringOverrides", () => {
  it("adds and updates entries for one language without touching others", () => {
    const current = { ar: { "a.b": "old" } };
    const merged = mergeUiStringOverrides(current, "bn", { "x.y": "নতুন" });
    expect(merged).toEqual({
      ar: { "a.b": "old" },
      bn: { "x.y": "নতুন" },
    });
  });

  it("deletes overrides on null or blank values and prunes empty languages", () => {
    const current = { bn: { "a.b": "keep", "c.d": "drop" } };
    const merged = mergeUiStringOverrides(current, "bn", { "c.d": null, "a.b": "  " });
    expect(merged).toEqual({});
  });

  it("merges en overrides so admins can reword the English dictionary", () => {
    const merged = mergeUiStringOverrides({}, "en", { "a.b": "Custom Cart" });
    expect(merged.en?.["a.b"]).toBe("Custom Cart");
  });

  it("prunes en overrides entirely once every field is cleared", () => {
    const merged = mergeUiStringOverrides({ en: { "a.b": "Custom" } }, "en", { "a.b": "" });
    expect(merged).toEqual({});
  });

  it("trims values and caps their length", () => {
    const merged = mergeUiStringOverrides({}, "bn", {
      "a.b": `  ${"x".repeat(UI_STRING_MAX_LENGTH + 50)}  `,
    });
    expect(merged.bn?.["a.b"]).toHaveLength(UI_STRING_MAX_LENGTH);
  });

  it("parses a serialized current blob before merging", () => {
    const merged = mergeUiStringOverrides('{"ar":{"a.b":"old"}}', "ar", { "a.b": "new" });
    expect(merged).toEqual({ ar: { "a.b": "new" } });
  });
});
