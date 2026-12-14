// lib/homepage-layout.ts
// Shared sanitization for the admin-managed homepage section layout. Both the
// homepage-sections API route and the admin client validate through this
// helper so the persisted layout always covers every known section, never
// contains duplicates or unknown ids, and never loses newly introduced
// default sections.

import type { HomepageSection } from "@/lib/constants";
import { DEFAULT_HOMEPAGE_SECTIONS } from "@/lib/constants";

const MAX_LABEL_LENGTH = 120;

// Validates a saved layout array section-by-section: unknown or duplicate ids
// are dropped, invalid labels/enabled flags fall back to the known defaults,
// and any default section missing from the saved layout is appended in its
// default position order so new sections can never drift out of the homepage.
export function sanitizeHomepageLayout(input: unknown): HomepageSection[] {
  const known = new Map(DEFAULT_HOMEPAGE_SECTIONS.map((s) => [s.id, s]));

  if (!Array.isArray(input)) {
    return DEFAULT_HOMEPAGE_SECTIONS.map((s) => ({ ...s }));
  }

  const seen = new Set<string>();
  const result: HomepageSection[] = [];

  for (const item of input) {
    if (typeof item !== "object" || item === null) continue;
    const candidate = item as Record<string, unknown>;
    if (typeof candidate.id !== "string" || !known.has(candidate.id) || seen.has(candidate.id)) {
      continue;
    }
    seen.add(candidate.id);
    const fallback = known.get(candidate.id)!;
    result.push({
      id: candidate.id,
      label:
        typeof candidate.label === "string" &&
        candidate.label.trim().length > 0 &&
        candidate.label.length <= MAX_LABEL_LENGTH
          ? candidate.label.trim()
          : fallback.label,
      enabled: typeof candidate.enabled === "boolean" ? candidate.enabled : fallback.enabled,
    });
  }

  for (const section of DEFAULT_HOMEPAGE_SECTIONS) {
    if (!seen.has(section.id)) {
      result.push({ ...section });
    }
  }

  return result;
}
