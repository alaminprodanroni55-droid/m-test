// lib/richBlockTranslations.ts
// Helpers for translating long-form article content that is stored either as a
// plain text body or as a serialized array of editorial layout blocks
// (RichDetailBlock[]). A per-language content override is always a string:
// either the translated plain body, or the fully translated blocks serialized
// back to JSON so the storefront renderer needs no special casing.

import { localizeText } from "@/lib/i18n-content";
import type { RichDetailBlock } from "@/types/ecommerce";

export interface CustomTab {
  title: string;
  content: string;
}

const BLOCK_TYPES: RichDetailBlock["type"][] = [
  "title",
  "paragraph",
  "bullet",
  "warning",
  "image",
  "video",
];

function isValidBlock(block: unknown): block is RichDetailBlock {
  if (block === null || typeof block !== "object") return false;
  const candidate = block as { type?: unknown; content?: unknown; bullets?: unknown };
  if (!BLOCK_TYPES.includes(candidate.type as RichDetailBlock["type"])) return false;
  if (typeof candidate.content !== "string") return false;
  if (candidate.bullets !== undefined) {
    if (!Array.isArray(candidate.bullets)) return false;
    if (candidate.bullets.some((b) => typeof b !== "string")) return false;
  }
  return true;
}

// Parses a serialized blocks payload. Returns null for plain-text bodies,
// empty values, and malformed or wrongly-typed JSON — callers then treat the
// value as a plain article body.
export function parseRichBlocks(raw: unknown): RichDetailBlock[] | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value.startsWith("[")) return null;
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const blocks = parsed.filter(isValidBlock);
    if (blocks.length === 0) return null;
    return blocks;
  } catch {
    return null;
  }
}

// Accepts structured block arrays (as returned by the product API) or
// serialized JSON strings (as stored in per-language overrides).
export function toRichBlocks(raw: unknown): RichDetailBlock[] | null {
  if (Array.isArray(raw)) {
    const blocks = raw.filter(isValidBlock);
    return blocks.length > 0 ? blocks : null;
  }
  return parseRichBlocks(raw);
}

// Maps editable text fields while keeping the block structure, ordering, and
// language-neutral media URLs (image/video use `content` as the source URL)
// identical to the base article so layout never shifts between languages.
export function translateBlockText(
  block: RichDetailBlock,
  text: string,
  bullets: string[] | undefined
): RichDetailBlock {
  if (block.type === "image" || block.type === "video") return { ...block };
  if (block.type === "bullet") {
    return { ...block, bullets: bullets ?? block.bullets ?? [] };
  }
  return { ...block, content: text };
}

// Resolves the localized editorial block array for a product section.
// The override lives under the "richDetails" translation key as a serialized
// block array; anything unparseable falls back to the base blocks.
export function localizeRichDetailBlocks(
  entity: unknown,
  language: unknown,
  fallbackBlocks: RichDetailBlock[] | null | undefined
): RichDetailBlock[] | null {
  if (!fallbackBlocks || fallbackBlocks.length === 0) return null;
  if (!language || language === "en") return fallbackBlocks;
  const override = localizeText(entity, language, "richDetails", "");
  return (override && parseRichBlocks(override)) || fallbackBlocks;
}

function isValidTab(tab: unknown): tab is CustomTab {
  if (tab === null || typeof tab !== "object") return false;
  const candidate = tab as { title?: unknown; content?: unknown };
  if (!candidate.title || !candidate.content) return false;
  return typeof candidate.title === "string" && typeof candidate.content === "string";
}

// Parses admin-defined custom tabs. Accepts structured arrays or serialized
// JSON strings; null means the product carries no usable custom tabs.
export function toCustomTabs(raw: unknown): CustomTab[] | null {
  if (Array.isArray(raw)) {
    const tabs = raw.filter(isValidTab);
    return tabs.length > 0 ? tabs : null;
  }
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value.startsWith("[")) return null;
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const tabs = parsed.filter(isValidTab);
    return tabs.length > 0 ? tabs : null;
  } catch {
    return null;
  }
}

// Resolves localized custom/dynamic tabs. The override lives under the
// "tabs" translation key as a serialized [{ title, content }] array; tab
// order and count always mirror the base product.
export function localizeProductTabs(
  entity: unknown,
  language: unknown,
  fallbackTabs: unknown
): CustomTab[] {
  const baseTabs = toCustomTabs(fallbackTabs) || [];
  if (!language || language === "en" || baseTabs.length === 0) return baseTabs;
  const override = localizeText(entity, language, "tabs", "");
  const parsed = override ? toCustomTabs(override) : null;
  return parsed || baseTabs;
}

// Clones base tabs for the admin tab editor so base text seeds the inputs.
export function cloneBaseTabs(tabs: CustomTab[]): CustomTab[] {
  return tabs.map((tab) => ({ ...tab }));
}

// Replaces the display text of one tab while mirroring the base structure.
export function translateTabText(tab: CustomTab, title: string, content: string): CustomTab {
  return { title, content };
}

// Deep-copies the base blocks with their texts intact. The admin editor seeds
// from this copy, so the administrator sees the base article text in place and
// edits only what changes per language.
export function cloneBaseBlocks(blocks: RichDetailBlock[]): RichDetailBlock[] {
  return blocks.map((block) => ({
    ...block,
    bullets: block.bullets ? [...block.bullets] : undefined,
  }));
}
