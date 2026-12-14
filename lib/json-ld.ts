// lib/json-ld.ts
//
// Serializes a JSON-LD object for embedding in a <script type="application/ld+json">
// tag. Raw JSON.stringify can emit "</script>" inside a string value, which
// terminates the tag early and lets content break out into executable HTML.
// Escaping "<" as \u003c is inert to JSON parsers but keeps the document safe.

export function stringifyJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
