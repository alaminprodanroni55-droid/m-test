// components/admin/TranslationsTab.tsx
// Central editor for per-language storefront content. The administrator picks
// an entity type (hero slide, journal post, lookbook, FAQ, or a storefront
// settings section), selects the item, and provides overrides for Bengali and
// Arabic. English lives in the model's base columns and is shown as the
// placeholder for reference. Values are merged into the translations JSON
// column via PUT /api/admin/translations. Product and Footer translations
// are edited inline in their own managers (Master Products form and the
// Footer manager), so those tabs are not listed here; their editor branches
// below stay intact for those flows.
//
// For journal posts whose base article body is structured as editorial layout
// blocks, the content field is translated through a block editor that keeps
// block order and media URLs identical to the base article and translates
// only the text (titles, paragraphs, quotes, bullets). Plain-text article
// bodies fall back to a regular body textarea.

"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import type { FC } from "react";
import { Languages, RefreshCw } from "lucide-react";
import type { TranslatableModel } from "@/lib/i18n-content";
import { STORE_SETTING_TRANSLATION_MODELS } from "@/lib/i18n-content";
import { parseRichBlocks, toRichBlocks, toCustomTabs } from "@/lib/richBlockTranslations";
import en from "@/locales/en.json";
import { parseAboutPageConfig } from "@/lib/about-page";
import { parseFaqPageConfig } from "@/lib/faq-page";
import { parseContactPageConfig } from "@/lib/contact-page";
import { parsePrivacyPageConfig } from "@/lib/privacy-page";
import { parseTermsPageConfig } from "@/lib/terms-page";
import { parseRefundPageConfig } from "@/lib/refund-page";
import type {
  HeroSlideRow,
  BlogRow,
  ProductRow,
  FaqRow,
  LookbookRow,
  StoreSettingRow,
  FooterNavBaseColumn,
  HeaderNavBaseLink,
  TrustBadgeBase,
  PassportBase,
  AboutPillarBase,
  PrivacySectionBase,
} from "./translations/editorTypes";
import { MODEL_ENTITIES, FIELD_LABELS, toEntries } from "./translations/editorConfig";
import { adminTranslationLanguages } from "@/lib/custom-languages";
import { useOptionalStoreSettings, useOptionalProducts } from "@/context/ProductsContext";
import {
  TabTranslationEditor,
  FooterNavTranslationEditor,
  HeaderNavTranslationEditor,
  StoreTrustBadgesTranslationEditor,
  AboutPillarsTranslationEditor,
  PrivacySectionsTranslationEditor,
  BadgeTranslationEditor,
  PassportTranslationEditor,
  BlockTranslationEditor,
} from "./translations/allEditors";

// Resolves the designed English default for an About page copy key so
// translators always see the base text even before the admin configures it
// in the Page Manager. Reads the static English dictionary directly, which
// keeps this tab free of the language context (same pattern as
// LanguageContext's own en fallback).
const aboutEnDefault = (key: string, fallback: string): string => {
  const section = (en as { about?: Record<string, string> }).about;
  const value = section?.[key];
  return typeof value === "string" && value.trim() ? value : fallback;
};

// Same pattern for the FAQ page header: resolves the designed English default
// directly from the static dictionary, independent of the language context.
const faqEnDefault = (key: string, fallback: string): string => {
  const section = (en as { faq?: Record<string, string> }).faq;
  const value = section?.[key];
  return typeof value === "string" && value.trim() ? value : fallback;
};

// Same pattern for the Privacy page header and display copy. The legal
// dictionary is nested, so keys may be dotted paths (e.g. "privacy.s1Title").
const privacyEnDefault = (key: string, fallback: string): string => {
  let node: unknown = (en as { legal?: unknown }).legal;
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null) {
      node = undefined;
      break;
    }
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" && node.trim() ? node : fallback;
};

// Same pattern for the Terms page header and display copy (legal dictionary).
const termsEnDefault = (key: string, fallback: string): string => {
  let node: unknown = (en as { legal?: unknown }).legal;
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null) {
      node = undefined;
      break;
    }
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" && node.trim() ? node : fallback;
};

// Same pattern for the Refund page header and display copy (legal dictionary).
const refundEnDefault = (key: string, fallback: string): string => {
  let node: unknown = (en as { legal?: unknown }).legal;
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null) {
      node = undefined;
      break;
    }
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" && node.trim() ? node : fallback;
};

// Same pattern for the Contact page header and display copy. The contact
// dictionary is nested, so keys may be dotted paths (e.g. "info.hoursValue").
const contactEnDefault = (key: string, fallback: string): string => {
  let node: unknown = (en as { contact?: unknown }).contact;
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null) {
      node = undefined;
      break;
    }
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" && node.trim() ? node : fallback;
};

const isStoreSettingsModel = (m: TranslatableModel): boolean => STORE_SETTING_TRANSLATION_MODELS.has(m);

const TranslationsTab: FC = () => {
  const [activeModel, setActiveModel] = useState<TranslatableModel>("heroSlide");
  const [heroSlides, setHeroSlides] = useState<HeroSlideRow[]>([]);
  const [blogPosts, setBlogPosts] = useState<BlogRow[]>([]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [footerSettings, setFooterSettings] = useState<StoreSettingRow[]>([]);
  const [lookbookItems, setLookbookItems] = useState<LookbookRow[]>([]);
  const [faqItems, setFaqItems] = useState<FaqRow[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [drafts, setDrafts] = useState<Record<string, Record<string, Record<string, string>>>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState("");

  const entity = MODEL_ENTITIES.find((e) => e.model === activeModel)!;

  // Built-in Bengali/Arabic plus the buyer's configured custom languages,
  // so every translation tab edits exactly the languages the store offers.
  const storeSettings = useOptionalStoreSettings();
  const patchProductTranslations = useOptionalProducts()?.patchProductTranslations;
  const languages = useMemo(
    () => adminTranslationLanguages(storeSettings?.languageConfig),
    [storeSettings?.languageConfig]
  );

  const loadList = useCallback(async (model: TranslatableModel) => {
    setIsLoading(true);
    setStatus("");
    try {
      const endpoint =
        model === "heroSlide"
          ? "/api/hero-slides"
          : model === "blogPost"
          ? "/api/blog"
          : model === "lookbook"
          ? "/api/lookbook"
          : model === "faq"
          ? "/api/faq"
          : isStoreSettingsModel(model)
          ? "/api/admin/settings"
          : "/api/products";
      const res = await fetch(endpoint);
      const data = await res.json();
      const list = Array.isArray(data) ? data : [data];
      if (model === "heroSlide") setHeroSlides(list);
      else if (model === "blogPost") setBlogPosts(list);
      else if (model === "lookbook") setLookbookItems(list as LookbookRow[]);
      else if (model === "faq") setFaqItems(list as FaqRow[]);
      else if (isStoreSettingsModel(model)) setFooterSettings(list as StoreSettingRow[]);
      else setProducts(list);
    } catch (err) {
      console.error("Translations list fetch error:", err);
      setStatus("Failed to load items.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadList(activeModel);
  }, [activeModel, loadList]);

  const items = useMemo(() => {
    if (activeModel === "heroSlide") return heroSlides.map((s) => ({ id: s.id, label: s.title }));
    if (activeModel === "blogPost") return blogPosts.map((p) => ({ id: p.id, label: p.title }));
    if (activeModel === "lookbook") return lookbookItems.map((l) => ({ id: l.id, label: l.title }));
    if (activeModel === "faq") return faqItems.map((f) => ({ id: f.id, label: f.question }));
    if (isStoreSettingsModel(activeModel))
      return footerSettings.map((s) => ({ id: s.id, label: MODEL_ENTITIES.find((e) => e.model === activeModel)?.label || "Store Settings" }));
    return products.map((p) => ({ id: String(p.id), label: p.title }));
  }, [activeModel, heroSlides, blogPosts, lookbookItems, faqItems, products, footerSettings]);

  const selectedItem = useMemo(() => {
    if (activeModel === "heroSlide") return heroSlides.find((s) => s.id === selectedId);
    if (activeModel === "blogPost") return blogPosts.find((p) => p.id === selectedId);
    if (activeModel === "lookbook") return lookbookItems.find((l) => l.id === selectedId);
    if (activeModel === "faq") return faqItems.find((f) => f.id === selectedId);
    if (isStoreSettingsModel(activeModel)) return footerSettings.find((s) => s.id === selectedId);
    return products.find((p) => String(p.id) === selectedId);
  }, [activeModel, selectedId, heroSlides, blogPosts, lookbookItems, faqItems, products, footerSettings]);

  useEffect(() => {
    setSelectedId((prev) =>
      prev && items.some((item) => item.id === prev) ? prev : items[0]?.id || ""
    );
  }, [activeModel, items]);

  const draftKey = `${activeModel}:${selectedId}`;

  const updateDraft = (lang: string, field: string, next: string) => {
    setDrafts((prev) => ({
      ...prev,
      [draftKey]: {
        ...prev[draftKey],
        [lang]: {
          ...prev[draftKey][lang],
          [field]: next,
        },
      },
    }));
  };
  const currentDraft = drafts[draftKey];

  useEffect(() => {
    if (!selectedItem || !selectedId) return;
    setDrafts((prev) => {
      if (prev[draftKey]) return prev;
      const saved = toEntries(selectedItem.translations) || {};
      const next = { ...prev, [draftKey]: {} } as Record<string, Record<string, Record<string, string>>>;
      languages.forEach((lang) => {
        next[draftKey][lang.code] = {};
        entity.fields.forEach((field) => {
          next[draftKey][lang.code][field] = (saved as Record<string, Record<string, string> | undefined>)[lang.code]?.[field] || "";
        });
      });
      return next;
    });
  }, [draftKey, selectedItem, selectedId, entity.fields, languages]);

  // Effective About page English base: the admin-configured Page Manager
  // copy when set, otherwise the designed English defaults, so translators
  // always see the exact text they are overriding.
  const baseAboutValues = useMemo<Record<string, string>>(() => {
    if (activeModel !== "aboutPage") return {} as Record<string, string>;
    const cfg = parseAboutPageConfig((selectedItem as StoreSettingRow | undefined)?.aboutPageConfig);
    const brandName = (selectedItem as StoreSettingRow | undefined)?.storeName || "Atelier";
    return {
      aboutEstablished: cfg.established || aboutEnDefault("established", "Established 1994"),
      aboutStoryTitle: cfg.storyTitle || aboutEnDefault("storyTitle", "The {brand} Story"),
      aboutHeroImageAlt: cfg.heroImageAlt || `${brandName} Artisanal Workshop`,
      aboutRootsKicker: cfg.rootsKicker || aboutEnDefault("rootsKicker", "Artisanal Roots"),
      aboutRootsTitle: cfg.rootsTitle || aboutEnDefault("rootsTitle", "Crafting Timeless Heritage In Every Single Stitch"),
      aboutRootsP1: cfg.rootsP1 || aboutEnDefault("rootsP1", "{brand} was founded on the philosophy that true luxury lies in patience and attention to detail. Every garment we design is meticulously crafted at our workshops using only raw, ethically sourced cashmere, full-grain saddle leather, and certified organic materials."),
      aboutRootsP2: cfg.rootsP2 || aboutEnDefault("rootsP2", "We do not believe in seasons or temporary fashion trends. Instead, we focus on producing limited private drop essentials intended to last a lifetime and be passed down to future generations."),
    };
  }, [activeModel, selectedItem]);

  // Effective FAQ page English base: the admin-configured Page Manager header
  // when set, otherwise the designed English defaults, so translators always
  // see the exact text they are overriding.
  const baseFaqValues = useMemo<Record<string, string>>(() => {
    if (activeModel !== "faqPage") return {} as Record<string, string>;
    const cfg = parseFaqPageConfig((selectedItem as StoreSettingRow | undefined)?.faqPageConfig);
    return {
      faqKicker: cfg.kicker || faqEnDefault("kicker", "Frequently Asked Questions"),
      faqTitle: cfg.title || faqEnDefault("title", "Care & Support Directory"),
    };
  }, [activeModel, selectedItem]);

  // Effective Contact page English base: the admin-configured Page Manager
  // copy when set, otherwise the designed English defaults, so translators
  // always see the exact text they are overriding.
  const baseContactValues = useMemo<Record<string, string>>(() => {
    if (activeModel !== "contactPage") return {} as Record<string, string>;
    const cfg = parseContactPageConfig((selectedItem as StoreSettingRow | undefined)?.contactPageConfig);
    const brandName = (selectedItem as StoreSettingRow | undefined)?.storeName || "Maison";
    return {
      contactKicker: cfg.kicker || contactEnDefault("kicker", "Client Services & Support"),
      contactTitle: cfg.title || contactEnDefault("title", "Boutique Correspondence"),
      contactAtelierHeading: (cfg.atelierHeading || contactEnDefault("atelier", "{store} Atelier")).replace("{store}", brandName),
      contactHoursValue: cfg.hoursValue || contactEnDefault("info.hoursValue", "Mon – Fri: 9:00 AM – 6:00 PM EST"),
      contactFormTitle: cfg.formTitle || contactEnDefault("form.title", "Send Private Correspondence"),
    };
  }, [activeModel, selectedItem]);

  // Effective Privacy page English base: the admin-configured Page Manager
  // copy when set, otherwise the designed English defaults, so translators
  // always see the exact text they are overriding.
  const basePrivacyValues = useMemo<Record<string, string>>(() => {
    if (activeModel !== "privacyPage") return {} as Record<string, string>;
    const cfg = parsePrivacyPageConfig((selectedItem as StoreSettingRow | undefined)?.privacyPageConfig);
    return {
      privacyKicker: cfg.kicker || privacyEnDefault("privacy.kicker", "Privacy & Compliance Directory"),
      privacyTitle: cfg.title || privacyEnDefault("privacy.title", "Privacy Policy"),
    };
  }, [activeModel, selectedItem]);

  // Effective Privacy sections base: the Page Manager sections when
  // configured, otherwise the four designed default policy sections.
  // Translated titles and bodies merge onto this list by index on the
  // storefront.
  const basePrivacySections = useMemo<Array<PrivacySectionBase> | null>(() => {
    if (activeModel !== "privacyPage") return null;
    const cfg = parsePrivacyPageConfig((selectedItem as StoreSettingRow | undefined)?.privacyPageConfig);
    if (cfg.sections && cfg.sections.length > 0) return cfg.sections;
    return [1, 2, 3, 4].map((n) => ({
      title: privacyEnDefault(`privacy.s${n}Title`, `Section ${n}`),
      body: privacyEnDefault(`privacy.s${n}Body`, ""),
    }));
  }, [activeModel, selectedItem]);

  // Effective Terms page English base: the admin-configured Page Manager
  // copy when set, otherwise the designed English defaults, so translators
  // always see the exact text they are overriding.
  const baseTermsValues = useMemo<Record<string, string>>(() => {
    if (activeModel !== "termsPage") return {} as Record<string, string>;
    const cfg = parseTermsPageConfig((selectedItem as StoreSettingRow | undefined)?.termsPageConfig);
    return {
      termsKicker: cfg.kicker || termsEnDefault("terms.kicker", "Legal Directory"),
      termsTitle: cfg.title || termsEnDefault("terms.title", "Terms of Service"),
    };
  }, [activeModel, selectedItem]);

  // Effective Terms sections base: the Page Manager sections when configured,
  // otherwise the five designed default policy sections. Translated titles
  // and bodies merge onto this list by index on the storefront.
  const baseTermsSections = useMemo<Array<PrivacySectionBase> | null>(() => {
    if (activeModel !== "termsPage") return null;
    const cfg = parseTermsPageConfig((selectedItem as StoreSettingRow | undefined)?.termsPageConfig);
    if (cfg.sections && cfg.sections.length > 0) return cfg.sections;
    return [1, 2, 3, 4, 5].map((n) => ({
      title: termsEnDefault(`terms.s${n}Title`, `Section ${n}`),
      body: termsEnDefault(`terms.s${n}Body`, ""),
    }));
  }, [activeModel, selectedItem]);

  // Effective Refund page English base: the admin-configured Page Manager
  // copy when set, otherwise the designed English defaults, so translators
  // always see the exact text they are overriding.
  const baseRefundValues = useMemo<Record<string, string>>(() => {
    if (activeModel !== "refundPage") return {} as Record<string, string>;
    const cfg = parseRefundPageConfig((selectedItem as StoreSettingRow | undefined)?.refundPageConfig);
    return {
      refundKicker: cfg.kicker || refundEnDefault("refund.kicker", "Concierge Care"),
      refundTitle: cfg.title || refundEnDefault("refund.title", "Refund & Return Policy"),
    };
  }, [activeModel, selectedItem]);

  // Effective Refund sections base: the Page Manager sections when configured,
  // otherwise the four designed default policy sections. Translated titles
  // and bodies merge onto this list by index on the storefront.
  const baseRefundSections = useMemo<Array<PrivacySectionBase> | null>(() => {
    if (activeModel !== "refundPage") return null;
    const cfg = parseRefundPageConfig((selectedItem as StoreSettingRow | undefined)?.refundPageConfig);
    if (cfg.sections && cfg.sections.length > 0) return cfg.sections;
    return [1, 2, 3, 4].map((n) => ({
      title: refundEnDefault(`refund.s${n}Title`, `Section ${n}`),
      body: refundEnDefault(`refund.s${n}Body`, ""),
    }));
  }, [activeModel, selectedItem]);

  const baseValues = useMemo(() => {
    if (!selectedItem) return {} as Record<string, string>;
    const record = selectedItem as unknown as Record<string, unknown>;
    const values: Record<string, string> = {};
    entity.fields.forEach((field) => {
      const raw = record[field];
      values[field] =
        typeof raw === "string"
          ? raw
          : Array.isArray(raw)
            ? raw.length > 0
              ? JSON.stringify(raw)
              : ""
            : "";
    });
    if (activeModel === "product") {
      const rawMix = (selectedItem as ProductRow | undefined)?.mixAndMatchConfig;
      let mix: { lookTitle?: string; lookQuote?: string } | null = null;
      if (rawMix) {
        try {
          mix = typeof rawMix === "string" ? JSON.parse(rawMix) : (rawMix as { lookTitle?: string; lookQuote?: string });
        } catch {
          mix = null;
        }
      }
      if (mix && typeof mix === "object") {
        values.mamTitle = mix.lookTitle || "";
        values.mamQuote = mix.lookQuote || "";
      }
    }
    if (activeModel === "aboutPage") {
      Object.assign(values, baseAboutValues);
    }
    if (activeModel === "faqPage") {
      Object.assign(values, baseFaqValues);
    }
    if (activeModel === "contactPage") {
      Object.assign(values, baseContactValues);
    }
    if (activeModel === "privacyPage") {
      Object.assign(values, basePrivacyValues);
    }
    if (activeModel === "termsPage") {
      Object.assign(values, baseTermsValues);
    }
    if (activeModel === "refundPage") {
      Object.assign(values, baseRefundValues);
    }
    return values;
  }, [selectedItem, activeModel, entity.fields, baseAboutValues, baseFaqValues, baseContactValues, basePrivacyValues, baseTermsValues, baseRefundValues]);


  // Effective About pillars base: the Page Manager pillars when configured,
  // otherwise the three designed default pillars. Translated titles and
  // bodies merge onto this list by index on the storefront.
  const baseAboutPillars = useMemo<Array<AboutPillarBase> | null>(() => {
    if (activeModel !== "aboutPage") return null;
    const cfg = parseAboutPageConfig((selectedItem as StoreSettingRow | undefined)?.aboutPageConfig);
    if (cfg.pillars && cfg.pillars.length > 0) return cfg.pillars;
    return [
      { icon: "Anchor", title: aboutEnDefault("pillar1Title", "Sustainable Heritage"), body: aboutEnDefault("pillar1Body", "We preserve age-old artisanal crafting techniques while implementing strictly organic, zero-waste production.") },
      { icon: "ShieldCheck", title: aboutEnDefault("pillar2Title", "Certified Quality"), body: aboutEnDefault("pillar2Body", "Each piece undergoes meticulous rigorous inspection, bearing a unique serial registration tag of absolute authenticity.") },
      { icon: "Compass", title: aboutEnDefault("pillar3Title", "Insured Worldwide Care"), body: aboutEnDefault("pillar3Body", "Offering elite worldwide express concierge shipment and easy complimentary 14-day directory returns.") },
    ];
  }, [activeModel, selectedItem]);

  // Structured base blocks exist for journal posts whose article body is a
  // serialized editorial block array (plain bodies use the textarea) and for
  // products carrying a premium specs layout. Base custom tabs are parsed
  // from the product's admin-defined tab list.
  const baseBlocks = useMemo(() => {
    if (activeModel === "blogPost") {
      return parseRichBlocks((selectedItem as BlogRow | undefined)?.content);
    }
    if (activeModel === "product") {
      return toRichBlocks((selectedItem as ProductRow | undefined)?.richDetails);
    }
    return null;
  }, [activeModel, selectedItem]);

  const baseTabs = useMemo(() => {
    if (activeModel !== "product") return null;
    return toCustomTabs((selectedItem as ProductRow | undefined)?.tabs);
  }, [activeModel, selectedItem]);

  const baseNavColumns = useMemo<Array<FooterNavBaseColumn> | null>(() => {
    if (activeModel !== "footerConfig") return null;
    const raw = (selectedItem as StoreSettingRow | undefined)?.footerNavConfig;
    if (!raw) return [];
    try {
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (!Array.isArray(parsed)) return [];
      return parsed as FooterNavBaseColumn[];
    } catch {
      return [];
    }
  }, [activeModel, selectedItem]);

  const baseHeaderNav = useMemo<Array<HeaderNavBaseLink> | null>(() => {
    if (activeModel !== "headerNav") return null;
    const raw = (selectedItem as StoreSettingRow | undefined)?.headerNavConfig;
    if (!raw) return [];
    try {
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (!Array.isArray(parsed)) return [];
      return parsed as Array<HeaderNavBaseLink>;
    } catch {
      return [];
    }
  }, [activeModel, selectedItem]);

  const baseStoreBadges = useMemo<Array<TrustBadgeBase & Record<string, unknown>> | null>(() => {
    if (activeModel !== "trustBadges") return null;
    const raw = (selectedItem as StoreSettingRow | undefined)?.trustBadgesConfig;
    if (!raw) return [];
    try {
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (!Array.isArray(parsed)) return [];
      return parsed as Array<TrustBadgeBase & Record<string, unknown>>;
    } catch {
      return [];
    }
  }, [activeModel, selectedItem]);

  const baseBadges = useMemo<Array<TrustBadgeBase> | null>(() => {
    if (activeModel !== "product") return null;
    const raw = (selectedItem as ProductRow | undefined)?.customTrustBadges;
    if (!raw) return [];
    try {
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (!Array.isArray(parsed)) return [];
      return parsed.map((b) => ({
        label: b?.label || "",
        description: b?.description || "",
      }));
    } catch {
      return [];
    }
  }, [activeModel, selectedItem]);

  const basePassport = useMemo<PassportBase | null>(() => {
    if (activeModel !== "product") return null;
    const raw = (selectedItem as ProductRow | undefined)?.passportConfig;
    if (!raw) return null;
    try {
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
      const cfg = parsed as PassportBase;
      const base: PassportBase = {
        manufacturingDate: cfg.manufacturingDate || "",
        factoryLocation: cfg.factoryLocation || "",
        masterArtisan: cfg.masterArtisan || "",
        certificationCode: cfg.certificationCode || "",
      };
      return base.manufacturingDate || base.factoryLocation || base.masterArtisan || base.certificationCode ? base : null;
    } catch {
      return null;
    }
  }, [activeModel, selectedItem]);

  const handleSave = async () => {
    setIsSaving(true);
    setStatus("");
    try {
      const results = await Promise.all(
        languages.map(async (lang) => {
          const values = currentDraft?.[lang.code] || {};
          const language = lang.code;
          const res = await fetch("/api/admin/translations", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ model: activeModel, id: selectedId, language, values }),
          });
          return res.ok;
        })
      );
      // Keep the shared admin catalog in sync for the product model so the
      // inline translations panel in the product form sees the new overrides
      // without waiting for a full refetch.
      if (activeModel === "product" && patchProductTranslations) {
        languages.forEach((lang, i) => {
          if (results[i] && selectedId !== "") {
            patchProductTranslations(Number(selectedId), lang.code, currentDraft?.[lang.code] || {});
          }
        });
      }
      setStatus(results.every((ok) => ok) ? "\u2713 Translations saved for all languages." : "Save failed for a language. Try again.");
    } catch (err) {
      console.error("Translation save error:", err);
      setStatus("Failed to save translations.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2.5 rounded-xl bg-[var(--gold)]/10 border border-[var(--gold)]/25 text-[var(--gold)]">
          <Languages size={20} />
        </div>
        <div>
          <h2 className="font-serif text-xl text-[var(--text)]">Content Translations</h2>
          <p className="text-[11px] text-[var(--muted)]">
            Bengali &amp; Arabic overrides. English base text always shows when an override is empty.
          </p>
        </div>
      </div>

      <div className="flex gap-3 flex-wrap mb-4">
        {MODEL_ENTITIES.map((e) => (
          <button
            key={e.key}
            type="button"
            onClick={() => setActiveModel(e.model)}
            className={`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-all ${
              activeModel === e.model
                ? "bg-[var(--gold)] text-black border-[var(--gold)]"
                : "bg-transparent text-[var(--muted)] border-[var(--border)] hover:border-[var(--gold)]/50"
            }`}
          >
            {e.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => loadList(activeModel)}
          className="px-3 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider border border-[var(--border)] text-[var(--muted)] hover:text-[var(--gold)] flex items-center gap-1.5"
        >
          <RefreshCw size={11} /> Refresh
        </button>
      </div>

      <select
        value={selectedId}
        onChange={(e) => setSelectedId(e.target.value)}
        className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2.5 text-xs text-[var(--text)]"
      >
        {items.length === 0 && <option value="">{isLoading ? "Loading\u2026" : "No items found"}</option>}
        {items.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label || item.id}
          </option>
        ))}
      </select>

      {selectedItem && currentDraft && (
        <div className="mt-6 space-y-6">
          {languages.map((lang) => (
            <div key={lang.code} className="border border-[var(--border)] rounded-xl p-4 bg-[var(--card-bg)]/40">
              <span className="text-[9px] uppercase tracking-[0.2em] text-[var(--gold)] font-extrabold block mb-3">
                {lang.flag} {lang.label}
              </span>
              {entity.fields.map((field) => {
                const isRTL = lang.dir === "rtl";
                if (activeModel === "product" && field === "customTrustBadges" && baseBadges && baseBadges.length > 0) {
                  return (
                    <label key={field} className="block mb-3 last:mb-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] block mb-1">
                        Product-Specific Trust Badges
                      </span>
                      <BadgeTranslationEditor
                        baseBadges={baseBadges}
                        value={currentDraft[lang.code]?.[field] || ""}
                        dir={isRTL ? "rtl" : "ltr"}
                        onChange={(next) => updateDraft(lang.code, field, next)}
                      />
                    </label>
                  );
                }
                if (activeModel === "product" && field === "passport" && basePassport) {
                  return (
                    <label key={field} className="block mb-3 last:mb-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] block mb-1">
                        Digital Passport &amp; Blockchain Provenance
                      </span>
                      <PassportTranslationEditor
                        basePassport={basePassport}
                        value={currentDraft[lang.code]?.[field] || ""}
                        dir={isRTL ? "rtl" : "ltr"}
                        onChange={(next) => updateDraft(lang.code, field, next)}
                      />
                    </label>
                  );
                }
                if (activeModel === "headerNav" && field === "headerNavConfig" && baseHeaderNav && baseHeaderNav.length > 0) {
                  return (
                    <label key={field} className="block mb-3 last:mb-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] block mb-1">
                        Header &amp; Mobile Navigation (With Sub-Menus)
                      </span>
                      <HeaderNavTranslationEditor
                        baseLinks={baseHeaderNav}
                        value={currentDraft[lang.code]?.[field] || ""}
                        dir={isRTL ? "rtl" : "ltr"}
                        onChange={(next) => updateDraft(lang.code, field, next)}
                      />
                    </label>
                  );
                }
                if (activeModel === "trustBadges" && field === "trustBadgesConfig" && baseStoreBadges && baseStoreBadges.length > 0) {
                  return (
                    <label key={field} className="block mb-3 last:mb-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] block mb-1">
                        Universal Store Trust Badges
                      </span>
                      <StoreTrustBadgesTranslationEditor
                        baseBadges={baseStoreBadges}
                        value={currentDraft[lang.code]?.[field] || ""}
                        dir={isRTL ? "rtl" : "ltr"}
                        onChange={(next) => updateDraft(lang.code, field, next)}
                      />
                    </label>
                  );
                }
                if (activeModel === "refundPage" && field === "refundSectionsConfig" && baseRefundSections && baseRefundSections.length > 0) {
                  return (
                    <label key={field} className="block mb-3 last:mb-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] block mb-1">
                        Refund Page — Policy Sections
                      </span>
                      <PrivacySectionsTranslationEditor
                        baseSections={baseRefundSections}
                        value={currentDraft[lang.code]?.[field] || ""}
                        dir={isRTL ? "rtl" : "ltr"}
                        onChange={(next) => updateDraft(lang.code, field, next)}
                      />
                    </label>
                  );
                }
                if (activeModel === "termsPage" && field === "termsSectionsConfig" && baseTermsSections && baseTermsSections.length > 0) {
                  return (
                    <label key={field} className="block mb-3 last:mb-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] block mb-1">
                        Terms Page — Policy Sections
                      </span>
                      <PrivacySectionsTranslationEditor
                        baseSections={baseTermsSections}
                        value={currentDraft[lang.code]?.[field] || ""}
                        dir={isRTL ? "rtl" : "ltr"}
                        onChange={(next) => updateDraft(lang.code, field, next)}
                      />
                    </label>
                  );
                }
                if (activeModel === "privacyPage" && field === "privacySectionsConfig" && basePrivacySections && basePrivacySections.length > 0) {
                  return (
                    <label key={field} className="block mb-3 last:mb-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] block mb-1">
                        Privacy Page — Policy Sections
                      </span>
                      <PrivacySectionsTranslationEditor
                        baseSections={basePrivacySections}
                        value={currentDraft[lang.code]?.[field] || ""}
                        dir={isRTL ? "rtl" : "ltr"}
                        onChange={(next) => updateDraft(lang.code, field, next)}
                      />
                    </label>
                  );
                }
                if (activeModel === "aboutPage" && field === "aboutPillarsConfig" && baseAboutPillars && baseAboutPillars.length > 0) {
                  return (
                    <label key={field} className="block mb-3 last:mb-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] block mb-1">
                        About Page — Brand Pillars
                      </span>
                      <AboutPillarsTranslationEditor
                        basePillars={baseAboutPillars}
                        value={currentDraft[lang.code]?.[field] || ""}
                        dir={isRTL ? "rtl" : "ltr"}
                        onChange={(next) => updateDraft(lang.code, field, next)}
                      />
                    </label>
                  );
                }
                if (activeModel === "footerConfig" && field === "footerNavConfig" && baseNavColumns && baseNavColumns.length > 0) {
                  return (
                    <label key={field} className="block mb-3 last:mb-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] block mb-1">
                        Navigation Link Columns
                      </span>
                      <FooterNavTranslationEditor
                        baseColumns={baseNavColumns}
                        value={currentDraft[lang.code]?.[field] || ""}
                        dir={isRTL ? "rtl" : "ltr"}
                        onChange={(next) => updateDraft(lang.code, field, next)}
                      />
                    </label>
                  );
                }
                if (activeModel === "product" && field === "richDetails" && baseBlocks) {
                  return (
                    <label key={field} className="block mb-3 last:mb-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] block mb-1">
                        Premium Specs Layout Blocks
                      </span>
                      <BlockTranslationEditor
                        baseBlocks={baseBlocks}
                        value={currentDraft[lang.code]?.[field] || ""}
                        dir={isRTL ? "rtl" : "ltr"}
                        onChange={(next) => updateDraft(lang.code, field, next)}
                      />
                    </label>
                  );
                }
                if (activeModel === "product" && field === "tabs" && baseTabs) {
                  return (
                    <label key={field} className="block mb-3 last:mb-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] block mb-1">
                        Custom &amp; Dynamic Tabs
                      </span>
                      <TabTranslationEditor
                        baseTabs={baseTabs}
                        value={currentDraft[lang.code]?.[field] || ""}
                        dir={isRTL ? "rtl" : "ltr"}
                        onChange={(next) => updateDraft(lang.code, field, next)}
                      />
                    </label>
                  );
                }
                if (activeModel === "blogPost" && field === "content" && baseBlocks) {
                  return (
                    <label key={field} className="block mb-3 last:mb-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] block mb-1">
                        Editorial Layout Blocks
                      </span>
                      <BlockTranslationEditor
                        baseBlocks={baseBlocks}
                        value={currentDraft[lang.code]?.[field] || ""}
                        dir={isRTL ? "rtl" : "ltr"}
                        onChange={(next) => updateDraft(lang.code, field, next)}
                      />
                    </label>
                  );
                }
                return (
                  <label key={field} className="block mb-3 last:mb-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] block mb-1">
                      {FIELD_LABELS[field] || field}
                    </span>
                    <textarea
                      dir={isRTL ? "rtl" : "ltr"}
                      rows={field === "content" ? 8 : (currentDraft[lang.code]?.[field] || "").length > 120 ? 4 : 2}
                      value={currentDraft[lang.code]?.[field] || ""}
                      placeholder={baseValues[field]}
                      onChange={(e) => updateDraft(lang.code, field, e.target.value)}
                      className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--gold)] outline-none"
                    />
                  </label>
                );
              })}
            </div>
          ))}

          <div className="flex items-center gap-4">
            <button
              type="button"
              disabled={isSaving || !selectedId}
              onClick={handleSave}
              className="px-6 py-2.5 rounded-lg bg-[var(--gold)] text-black text-[10px] font-extrabold uppercase tracking-widest disabled:opacity-50 hover:brightness-110 transition-all"
            >
              {isSaving ? "Saving\u2026" : "Save Translations"}
            </button>
            {status && <span className="text-[11px] text-[var(--muted)]">{status}</span>}
          </div>
        </div>
      )}
    </div>
  );
};

export default TranslationsTab;
