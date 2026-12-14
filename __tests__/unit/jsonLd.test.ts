// __tests__/unit/jsonLd.test.ts
// Verifies the JSON-LD serializer escapes "<" so admin-authored content can
// never terminate the surrounding <script> tag early.

import { stringifyJsonLd } from "@/lib/json-ld";

describe("stringifyJsonLd", () => {
  it("serializes plain objects to valid JSON", () => {
    const out = stringifyJsonLd({ "@type": "FAQPage", count: 2 });
    expect(JSON.parse(out)).toEqual({ "@type": "FAQPage", count: 2 });
  });

  it("escapes </script> sequences inside string values", () => {
    const out = stringifyJsonLd({ answer: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("</script>");
    expect(JSON.parse(out).answer).toBe("</script><script>alert(1)</script>");
  });

  it("escapes every raw < character", () => {
    expect(stringifyJsonLd({ a: "<b>bold</b>" })).not.toContain("<");
  });
});
