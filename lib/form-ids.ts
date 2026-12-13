// lib/form-ids.ts
// Stable identifiers for dynamic form rows (variants, attributes, tabs,
// detail blocks). React keys derived from array indexes jump focus and mix
// row state whenever a middle row is deleted, so rows carry their own id.

export function newRowId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 8)}`;
}
