// stores/useProductFormStore.ts
// Zustand state management for the product creation and editing form.
// Handles all product fields including variants, SKU matrix, bundles,
// cross-sell, outlet stock, digital passport, sourcing map, and more.

import { create } from "zustand";
import { parseSourcingConfig, withStageIds } from "@/lib/sourcing";
import { newRowId } from "@/lib/form-ids";
import type { FormVariant } from "@/types/admin";
import type {BnplConfig, PassportConfig, MixAndMatchConfig, 
  Product,
  ProductSKU,
  RichDetailBlock,
  SourcingStage,
  TrustBadgeItem,
} from "@/types/ecommerce";

// Per-language product translation draft. Simple fields hold the override
// string directly ("" = no override); structured fields mirror the base
// product's arrays so the admin edits translations in place and the
// serialized JSON stays index-aligned with the base data on save.
export interface TranslatedBlockDraft {
  type: RichDetailBlock["type"];
  content: string;
  bullets?: string[];
}

export interface TranslatedStageDraft {
  phase: string;
  location: string;
  artisan: string;
  carbonOffset: string;
  details: string;
}

export interface ProductTranslationDraft {
  simple: Record<string, string>;
  richDetails: TranslatedBlockDraft[];
  tabs: Array<{ title: string; content: string }>;
  badges: Array<{ label: string; description: string }>;
  passport: { manufacturingDate: string; factoryLocation: string; masterArtisan: string; certificationCode: string };
  sourcing: TranslatedStageDraft[];
}

export type ProductTranslationDraftMap = Record<string, ProductTranslationDraft>;

const EMPTY_PASSPORT_DRAFT = { manufacturingDate: "", factoryLocation: "", masterArtisan: "", certificationCode: "" };

const emptyTranslationDraft = (): ProductTranslationDraft => ({
  simple: {},
  richDetails: [],
  tabs: [],
  badges: [],
  passport: { ...EMPTY_PASSPORT_DRAFT },
  sourcing: [],
});

// Seeds one language's draft from the base product arrays (so the editor
// always mirrors the base count/order), then overlays stored overrides so
// previously saved translations load back into the inline panel.
export function buildTranslationDraft(product: Product, lang: string): ProductTranslationDraft {
  if (lang === "en") return emptyTranslationDraft();

  const baseBlocks: TranslatedBlockDraft[] = (product.richDetails || []).map((b) => ({
    type: b.type,
    content: b.content || "",
    ...(b.bullets ? { bullets: [...b.bullets] } : {}),
  }));
  const baseTabs = (product.tabs || []).map((t) => ({ title: t.title || "", content: t.content || "" }));
  const badgesSrc: TrustBadgeItem[] = (() => {
    const raw = product.customTrustBadges;
    if (Array.isArray(raw)) return raw;
    if (typeof raw === "string") {
      try { const parsed = JSON.parse(raw); return Array.isArray(parsed) ? parsed : []; } catch { return []; }
    }
    return [];
  })();
  const baseBadges = badgesSrc.map((b) => ({
    label: b.label || "",
    description: b.description || "",
  }));
  const passportSrc = typeof product.passportConfig === "string"
    ? (() => { try { return JSON.parse(product.passportConfig); } catch { return null; } })()
    : product.passportConfig;
  const basePassport = {
    manufacturingDate: (passportSrc?.manufacturingDate as string) || "",
    factoryLocation: (passportSrc?.factoryLocation as string) || "",
    masterArtisan: (passportSrc?.masterArtisan as string) || "",
    certificationCode: (passportSrc?.certificationCode as string) || "",
  };
  const baseStages: TranslatedStageDraft[] = parseSourcingConfig(product.sourcingConfig).stages.map((s) => ({
    phase: s.phase || "",
    location: s.location || "",
    artisan: s.artisan || "",
    carbonOffset: s.carbonOffset || "",
    details: s.details || "",
  }));

  const stored = (() => {
    const raw = product.translations;
    if (!raw) return {};
    if (typeof raw === "string") { try { return JSON.parse(raw); } catch { return {}; } }
    return raw;
  })();
  const entries = (stored || {})[lang];
  const entry = entries && typeof entries === "object" ? (entries as Record<string, unknown>) : {};
  const draft = emptyTranslationDraft();

  "title,details,care,category,badgeText,mamTitle,mamQuote".split(",").forEach((field) => {
    const value = entry[field];
    if (typeof value === "string") draft.simple[field] = value;
  });

  const parseArr = (key: string): unknown[] => {
    const rawValue = entry[key];
    if (typeof rawValue !== "string" || !rawValue.trim().startsWith("[")) return [];
    try { const parsed = JSON.parse(rawValue); return Array.isArray(parsed) ? parsed : []; } catch { return []; }
  };

  const storedBlocks = parseArr("richDetails");
  draft.richDetails = baseBlocks.map((b, i) => {
    const s = storedBlocks[i] as { content?: unknown; bullets?: unknown } | undefined;
    return {
      type: b.type,
      content: typeof s?.content === "string" ? s.content : b.content,
      ...(b.bullets
        ? { bullets: Array.isArray(s?.bullets)
            ? (s.bullets as unknown[]).map((x, j) => (typeof x === "string" ? x : (b.bullets as string[])[j] ?? ""))
            : [...b.bullets] }
        : {}),
    };
  });

  const storedTabs = parseArr("tabs");
  draft.tabs = baseTabs.map((t, i) => {
    const s = storedTabs[i] as { title?: unknown; content?: unknown } | undefined;
    return {
      title: typeof s?.title === "string" ? s.title : t.title,
      content: typeof s?.content === "string" ? s.content : t.content,
    };
  });

  const storedBadges = parseArr("customTrustBadges");
  draft.badges = baseBadges.map((b, i) => {
    const s = storedBadges[i] as { label?: unknown; description?: unknown } | undefined;
    return {
      label: typeof s?.label === "string" ? s.label : b.label,
      description: typeof s?.description === "string" ? s.description : b.description,
    };
  });

  const storedPassportRaw = entry["passport"];
  const storedPassport = typeof storedPassportRaw === "string" && storedPassportRaw.trim().startsWith("{")
    ? (() => { try { return JSON.parse(storedPassportRaw); } catch { return null; } })()
    : null;
  draft.passport = {
    manufacturingDate: typeof storedPassport?.manufacturingDate === "string" ? storedPassport.manufacturingDate : basePassport.manufacturingDate,
    factoryLocation: typeof storedPassport?.factoryLocation === "string" ? storedPassport.factoryLocation : basePassport.factoryLocation,
    masterArtisan: typeof storedPassport?.masterArtisan === "string" ? storedPassport.masterArtisan : basePassport.masterArtisan,
    certificationCode: typeof storedPassport?.certificationCode === "string" ? storedPassport.certificationCode : basePassport.certificationCode,
  };

  const storedStages = parseArr("sourcing");
  draft.sourcing = baseStages.map((s, i) => {
    const o = storedStages[i] as Record<string, unknown> | undefined;
    const pick = (key: keyof TranslatedStageDraft) =>
      o && typeof o[key] === "string" ? (o[key] as string) : s[key];
    return { phase: pick("phase"), location: pick("location"), artisan: pick("artisan"), carbonOffset: pick("carbonOffset"), details: pick("details") };
  });

  return draft;
}

// Builds drafts for every language the product may carry: the built-in bn/ar
// tabs plus any language already stored on the row.
export function buildTranslationDrafts(product: Product): ProductTranslationDraftMap {
  const stored = (() => {
    const raw = product.translations;
    if (!raw) return {};
    if (typeof raw === "string") { try { return JSON.parse(raw); } catch { return {}; } }
    return raw;
  })();
  const langs = new Set<string>(["bn", "ar", ...Object.keys(stored || {})]);
  const drafts: ProductTranslationDraftMap = {};
  langs.forEach((lang) => {
    if (lang === "en") return;
    drafts[lang] = buildTranslationDraft(product, lang);
  });
  return drafts;
}


export interface ProductFormState {
  // -- 1. Basic Identity --
  editingProduct: Product | null;
  newTitle: string;
  newSku: string;
  newDetails: string;
  newPrice: number | "";
  newOldPrice?: number;
  newCategory: string;
  selectedSizeChartId: string;
  soldLast24h?: number;
  badgeText: string;

  // -- Product translations (inline panel in the form modal) --
  productTranslations: ProductTranslationDraftMap;
  translationsEdited: Record<string, boolean>;
  translationsPanelOpen: boolean;
  translationsFocusField: string;
  translationsActiveLang: string;

  // -- 2. Variants & SKU Matrix --
  variants: FormVariant[];
  formAttributes: { id?: string; name: string; valuesString: string }[];
  skuMatrix: ProductSKU[];
  // Fingerprint of the variant/attribute inputs the matrix was generated
  // from — lets the UI flag the matrix as stale after upstream edits.
  skuMatrixFingerprint: string;

  // -- 3. Layout & Tabs --
  richDetails: RichDetailBlock[];
  productTabs: { id?: string; title: string; content: string }[];

  // -- 4. Bundles & Complete The Look --
  bundleEnabled: boolean;
  duoDiscount: number;
  trioDiscount: number;
  mamEnabled: boolean;
  mamTitle: string;
  mamQuote: string;
  mamImage: string;
  mamDiscount: number;
  mamSelectedIds: number[];
  mamSearch: string;

  // -- 5. Personalization & MTM --
  giftWrapAllowed: boolean;
  monogramAllowed: boolean;
  monogramX?: number;
  monogramY?: number;
  monogramWidth: number;
  monogramRotation: number;
  mtmAllowed: boolean;

  // -- 6. Promotional Badges --
  isFlashSale: boolean;
  isTrending: boolean;
  isDealOfTheDay: boolean;

  // -- 7. Cross-Sell (FBT) --
  fbtSelectedIds: number[];
  fbtSearchQuery: string;

  // -- 8. Services & Outlets Stock --
  privateServicesEnabled: boolean;
  productOutletStock: Record<string, number>;
  customTrustBadgesInput: TrustBadgeItem[];

  // -- 9. BNPL & Multi-Gateway Rules --
  bnplEnabled: boolean;
  bnplInstallments: number;
  enableKlarna: boolean;
  klarnaInstallments: number;
  enableAfterpay: boolean;
  afterpayInstallments: number;
  enableEmi: boolean;
  emiTenures: number[];
  enableCardlessEmi: boolean;

  // -- 10. Interactive 3D, AR, Passport & Sourcing --
  threeSixtyEnabled: boolean;
  threeSixtyInput: string;
  arEnabled: boolean;
  arGltfUrlInput: string;
  arUsdzUrlInput: string;
  passportEnabled: boolean;
  passportMfgDate: string;
  passportFactory: string;
  passportArtisan: string;
  passportCertCode: string;
  sourcingEnabled: boolean;
  sourcingStagesInput: SourcingStage[];

  // -- ACTIONS / SETTERS --
  setField: <K extends keyof ProductFormState>(field: K, value: ProductFormState[K]) => void;
  setVariants: (variants: FormVariant[] | ((prev: FormVariant[]) => FormVariant[])) => void;
  setRichDetails: (details: RichDetailBlock[] | ((prev: RichDetailBlock[]) => RichDetailBlock[])) => void;
  setFormAttributes: (
    attrs:
      | { name: string; valuesString: string }[]
      | ((
          prev: { name: string; valuesString: string }[]
        ) => { name: string; valuesString: string }[])
  ) => void;
  setSkuMatrix: (matrix: ProductSKU[]) => void;
  setSourcingStagesInput: (stages: SourcingStage[] | ((prev: SourcingStage[]) => SourcingStage[])) => void;
  setProductOutletStock: (
    stock: Record<string, number> | ((prev: Record<string, number>) => Record<string, number>)
  ) => void;
  setCustomTrustBadgesInput: (
    badges: TrustBadgeItem[] | ((prev: TrustBadgeItem[]) => TrustBadgeItem[])
  ) => void;
  setProductTabs: (
    tabs:
      | { title: string; content: string }[]
      | ((
          prev: { title: string; content: string }[]
        ) => { title: string; content: string }[])
  ) => void;
  setMamSelectedIds: (ids: number[] | ((prev: number[]) => number[])) => void;
  setFbtSelectedIds: (ids: number[] | ((prev: number[]) => number[])) => void;

  // Helper Matrix Generator & Slicers
  generateSKUMatrix: () => void;
  addDetailBlock: (type: RichDetailBlock["type"]) => void;
  updateDetailBlock: (idx: number, content: string) => void;
  addBulletItem: (blockIdx: number) => void;
  updateBulletItem: (blockIdx: number, bulletIdx: number, val: string) => void;

  // -- Product translation actions --
  ensureTranslationDraft: (lang: string, seed: ProductTranslationDraft) => void;
  setTranslationsActiveLang: (lang: string) => void;
  openTranslationsPanel: (focusField?: string) => void;
  closeTranslationsPanel: () => void;
  setTranslationSimple: (lang: string, field: string, value: string) => void;
  updateTranslatedBlock: (lang: string, idx: number, patch: Partial<TranslatedBlockDraft>) => void;
  updateTranslatedTab: (lang: string, idx: number, patch: { title?: string; content?: string }) => void;
  updateTranslatedBadge: (lang: string, idx: number, patch: { label?: string; description?: string }) => void;
  updateTranslatedPassport: (lang: string, patch: Partial<ProductTranslationDraft["passport"]>) => void;
  updateTranslatedStage: (lang: string, idx: number, patch: Partial<TranslatedStageDraft>) => void;

  // Life-Cycle Actions
  resetForm: () => void;
  loadProductForEdit: (product: Product) => void;
}

const INITIAL_VARIANTS: FormVariant[] = [
  { id: "var-initial", color: "", image: "", images: [], price: "" as const, oldPrice: undefined, stock: "" as const },
];

const INITIAL_FORM_STATE = {
  editingProduct: null as Product | null,
  newTitle: "",
  newSku: "",
  newDetails: "",
  newPrice: "" as number | "",
  newOldPrice: undefined as number | undefined,
  newCategory: "",
  selectedSizeChartId: "",
  soldLast24h: undefined as number | undefined,
  badgeText: "",

  productTranslations: {} as ProductTranslationDraftMap,
  translationsEdited: {} as Record<string, boolean>,
  translationsPanelOpen: false,
  translationsFocusField: "",
  translationsActiveLang: "bn",

  variants: INITIAL_VARIANTS,
  formAttributes: [{ id: "attr-initial", name: "", valuesString: "" }],
  skuMatrix: [] as ProductSKU[],
  skuMatrixFingerprint: "",

  richDetails: [{ id: "blk-initial", type: "paragraph" as const, content: "" }] as RichDetailBlock[],
  productTabs: [] as { id?: string; title: string; content: string }[],

  bundleEnabled: false,
  duoDiscount: 10,
  trioDiscount: 15,
  mamEnabled: false,
  mamTitle: "",
  mamQuote: "",
  mamImage: "",
  mamDiscount: 8,
  mamSelectedIds: [] as number[],
  mamSearch: "",

  // Personalization & bespoke tailoring defaults (disabled by default)
  giftWrapAllowed: false,
  monogramAllowed: false,
  monogramX: undefined as number | undefined,
  monogramY: undefined as number | undefined,
  monogramWidth: 30,
  monogramRotation: 0,
  mtmAllowed: false,

  // Promotional campaign flags
  isFlashSale: false,
  isTrending: false,
  isDealOfTheDay: false,

  // Cross-sell & recommended accessories
  fbtSelectedIds: [] as number[],
  fbtSearchQuery: "",

  // Store services & outlet inventory allocation
  privateServicesEnabled: false,
  productOutletStock: {} as Record<string, number>,
  customTrustBadgesInput: [] as TrustBadgeItem[],

  // Flexible finance & BNPL rules
  bnplEnabled: false,
  bnplInstallments: 4,
  enableKlarna: true,
  klarnaInstallments: 4,
  enableAfterpay: true,
  afterpayInstallments: 3,
  enableEmi: true,
  emiTenures: [3, 6, 12, 24],
  enableCardlessEmi: true,

  // 3D, Web-AR, Digital Passport & GPS Provenance (disabled by default)
  threeSixtyEnabled: false,
  threeSixtyInput: "",
  arEnabled: false,
  arGltfUrlInput: "",
  arUsdzUrlInput: "",
  passportEnabled: false,
  passportMfgDate: "",
  passportFactory: "",
  passportArtisan: "",
  passportCertCode: "",
  sourcingEnabled: false,
  sourcingStagesInput: [] as SourcingStage[],
};

export const useProductFormStore = create<ProductFormState>((set, get) => ({
  ...INITIAL_FORM_STATE,

  setField: (field, value) => set({ [field]: value } as unknown as Partial<ProductFormState>),

  setVariants: (variants) =>
    set((state) => ({
      variants: typeof variants === "function" ? variants(state.variants) : variants,
    })),

  setRichDetails: (details) =>
    set((state) => ({
      richDetails: typeof details === "function" ? details(state.richDetails) : details,
    })),

  setFormAttributes: (attrs) =>
    set((state) => ({
      formAttributes: typeof attrs === "function" ? attrs(state.formAttributes) : attrs,
    })),

  setSkuMatrix: (skuMatrix) => set({ skuMatrix }),
  setSourcingStagesInput: (stages) =>
    set((state) => ({
      sourcingStagesInput: typeof stages === "function" ? stages(state.sourcingStagesInput) : stages,
    })),

  setProductOutletStock: (stock) =>
    set((state) => ({
      productOutletStock: typeof stock === "function" ? stock(state.productOutletStock) : stock,
    })),

  setCustomTrustBadgesInput: (badges) =>
    set((state) => ({
      customTrustBadgesInput: typeof badges === "function" ? badges(state.customTrustBadgesInput) : badges,
    })),

  setProductTabs: (tabs) =>
    set((state) => ({
      productTabs: typeof tabs === "function" ? tabs(state.productTabs) : tabs,
    })),

  setMamSelectedIds: (ids) =>
    set((state) => ({
      mamSelectedIds: typeof ids === "function" ? ids(state.mamSelectedIds) : ids,
    })),

  setFbtSelectedIds: (ids) =>
    set((state) => ({
      fbtSelectedIds: typeof ids === "function" ? ids(state.fbtSelectedIds) : ids,
    })),

  addDetailBlock: (type) =>
    set((state) => ({
      richDetails: [
        ...state.richDetails,
        { id: newRowId("blk"), type, content: "", bullets: type === "bullet" ? [""] : undefined },
      ],
    })),

  updateDetailBlock: (idx, content) =>
    set((state) => {
      const updated = [...state.richDetails];
      if (updated[idx]) updated[idx].content = content;
      return { richDetails: updated };
    }),

  addBulletItem: (blockIdx) =>
    set((state) => {
      const updated = [...state.richDetails];
      if (updated[blockIdx]?.bullets) {
        updated[blockIdx].bullets = [...updated[blockIdx].bullets!, ""];
      }
      return { richDetails: updated };
    }),

  updateBulletItem: (blockIdx, bulletIdx, val) =>
    set((state) => {
      const updated = [...state.richDetails];
      if (updated[blockIdx]?.bullets) {
        updated[blockIdx].bullets![bulletIdx] = val;
      }
      return { richDetails: updated };
    }),

  generateSKUMatrix: () => {
    const { formAttributes, variants, newSku, newPrice } = get();
    const generated: ProductSKU[] = [];
    const attrs = formAttributes
      .map((attr) => ({
        name: attr.name,
        values: attr.valuesString.split(",").map((s) => s.trim()).filter(Boolean),
      }))
      .filter((attr) => attr.name && attr.values.length > 0);

    const cartesian = (arrays: string[][]) => {
      return arrays.reduce<string[][]>(
        (a, b) => a.flatMap((d) => b.map((e) => [d, e].flat())),
        [[]]
      );
    };

    const specNames = attrs.map((a) => a.name);
    const specValuesArrays = attrs.map((a) => a.values);

    variants.forEach((variant) => {
      const colorName = variant.color || "Default";
      if (specValuesArrays.length > 0) {
        const combinations = cartesian(specValuesArrays);
        combinations.forEach((combo) => {
          const specsObj: Record<string, string> = {};
          combo.forEach((val, idx) => {
            specsObj[specNames[idx]] = val;
          });
          const comboCode = `${newSku || "MS"}-${colorName.toUpperCase()}-${combo.join("-")}`
            .toUpperCase()
            .replace(/\s+/g, "");

          generated.push({
            id: newRowId("sku"),
            skuCode: comboCode,
            color: colorName,
            specs: specsObj,
            price:
              variant.price !== "" && variant.price !== undefined
                ? Number(variant.price)
                : Number(newPrice) || 0,
            oldPrice: typeof variant.oldPrice === "number" ? variant.oldPrice : undefined,
            stock: typeof variant.stock === "number" ? variant.stock : 0,
          });
        });
      }
    });

    const fingerprint = JSON.stringify({
      attrs: attrs.map((a) => [a.name, a.values]),
      variants: variants.map((v) => [v.color, v.price ?? "", v.oldPrice ?? "", v.stock ?? ""]),
      newSku,
      newPrice,
    });

    set({ skuMatrix: generated, skuMatrixFingerprint: fingerprint });
  },

  // -- Product translations --
  ensureTranslationDraft: (lang, seed) =>
    set((state) => {
      if (state.productTranslations[lang]) return {};
      return { productTranslations: { ...state.productTranslations, [lang]: seed } };
    }),

  setTranslationsActiveLang: (lang) => set({ translationsActiveLang: lang }),

  openTranslationsPanel: (focusField) =>
    set((state) => ({
      translationsPanelOpen: true,
      translationsFocusField: focusField || "",
      translationsActiveLang: state.translationsActiveLang || "bn",
    })),

  closeTranslationsPanel: () => set({ translationsPanelOpen: false, translationsFocusField: "" }),

  // Every edit marks its language dirty so the save path only writes
  // languages the admin actually touched — untouched languages are never
  // rewritten and can never be accidentally cleared.
  setTranslationSimple: (lang, field, value) =>
    set((state) => ({
      productTranslations: {
        ...state.productTranslations,
        [lang]: {
          ...(state.productTranslations[lang] ?? emptyTranslationDraft()),
          simple: { ...(state.productTranslations[lang]?.simple ?? {}), [field]: value },
        },
      },
      translationsEdited: { ...state.translationsEdited, [lang]: true },
    })),

  updateTranslatedBlock: (lang, idx, patch) =>
    set((state) => {
      const draft = state.productTranslations[lang] ?? emptyTranslationDraft();
      return {
        productTranslations: {
          ...state.productTranslations,
          [lang]: { ...draft, richDetails: draft.richDetails.map((b, i) => (i === idx ? { ...b, ...patch } : b)) },
        },
        translationsEdited: { ...state.translationsEdited, [lang]: true },
      };
    }),

  updateTranslatedTab: (lang, idx, patch) =>
    set((state) => {
      const draft = state.productTranslations[lang] ?? emptyTranslationDraft();
      return {
        productTranslations: {
          ...state.productTranslations,
          [lang]: { ...draft, tabs: draft.tabs.map((t, i) => (i === idx ? { ...t, ...patch } : t)) },
        },
        translationsEdited: { ...state.translationsEdited, [lang]: true },
      };
    }),

  updateTranslatedBadge: (lang, idx, patch) =>
    set((state) => {
      const draft = state.productTranslations[lang] ?? emptyTranslationDraft();
      return {
        productTranslations: {
          ...state.productTranslations,
          [lang]: { ...draft, badges: draft.badges.map((b, i) => (i === idx ? { ...b, ...patch } : b)) },
        },
        translationsEdited: { ...state.translationsEdited, [lang]: true },
      };
    }),

  updateTranslatedPassport: (lang, patch) =>
    set((state) => {
      const draft = state.productTranslations[lang] ?? emptyTranslationDraft();
      return {
        productTranslations: {
          ...state.productTranslations,
          [lang]: { ...draft, passport: { ...draft.passport, ...patch } },
        },
        translationsEdited: { ...state.translationsEdited, [lang]: true },
      };
    }),

  updateTranslatedStage: (lang, idx, patch) =>
    set((state) => {
      const draft = state.productTranslations[lang] ?? emptyTranslationDraft();
      return {
        productTranslations: {
          ...state.productTranslations,
          [lang]: { ...draft, sourcing: draft.sourcing.map((s, i) => (i === idx ? { ...s, ...patch } : s)) },
        },
        translationsEdited: { ...state.translationsEdited, [lang]: true },
      };
    }),

  resetForm: () => set({
    ...INITIAL_FORM_STATE,
    productTranslations: {},
    translationsEdited: {},
  }),

  // -- Loading method that hydrates all fields from a product for editing --
  loadProductForEdit: (p: Product) => {
    const bConfig = p.bnplConfig || ({} as BnplConfig);

    // 1. Cross-Sell (FBT) parsing and loading
    let parsedFbtIds: number[] = [];
    if (p.fbtConfig) {
      try {
        const fbt = typeof p.fbtConfig === "string" ? JSON.parse(p.fbtConfig) : p.fbtConfig;
        if (fbt && Array.isArray(fbt.productIds)) {
          parsedFbtIds = fbt.productIds.map(Number);
        } else if (Array.isArray(fbt)) {
          parsedFbtIds = fbt.map(Number);
        }
      } catch (_e) {}
    }

    // 2. Flagship Outlet Stock parsing and loading
    const parsedOutletStock: Record<string, number> = {};
    if (p.outletStock) {
      try {
        const rawOutlets = typeof p.outletStock === "string" ? JSON.parse(p.outletStock) : p.outletStock;
        if (Array.isArray(rawOutlets)) {
          rawOutlets.forEach((item: { outletId?: number | string; stock?: number | string }) => {
            if (item.outletId) {
              parsedOutletStock[item.outletId] = Number(item.stock || 0);
            }
          });
        } else if (typeof rawOutlets === "object" && rawOutlets !== null) {
          Object.entries(rawOutlets).forEach(([k, v]) => {
            parsedOutletStock[k] = Number(v || 0);
          });
        }
      } catch (_e) {}
    }

    // 3. Digital Passport parsing and loading
    let passportParsed: PassportConfig | null = null;
    if (p.passportConfig) {
      try {
        passportParsed = typeof p.passportConfig === "string" ? JSON.parse(p.passportConfig) : p.passportConfig;
      } catch (_e) {}
    }

    // 4. GPS Sourcing Map parsing and loading (shared parser in lib/sourcing.ts)
    const sourcingParsed = parseSourcingConfig(p.sourcingConfig);
    const sourcingEnabled = sourcingParsed.enabled;
    const sourcingStagesList = withStageIds(sourcingParsed.stages);

    // 5. Complete the Look (MAM) parsing and loading
    let mamParsed: MixAndMatchConfig | null = p.mixAndMatchConfig || null;
    if (typeof mamParsed === "string") {
      try {
        mamParsed = JSON.parse(mamParsed);
      } catch (_e) {}
    }

    set({
      editingProduct: p,
      newTitle: p.title,
      newSku: p.sku || "",
      newDetails: p.details || "",
      selectedSizeChartId: p.sizeChartTemplateId || "",
      newCategory: p.category,
      newPrice: p.price,
      newOldPrice: p.oldPrice ?? undefined,
      soldLast24h: p.soldLast24h ?? undefined,
      badgeText: p.badgeText || "",

      formAttributes:
        p.attributes && p.attributes.length > 0
          ? p.attributes.map((attr) => ({ id: newRowId("attr"), name: attr.name, valuesString: attr.values.join(", ") }))
          : [{ id: "attr-initial", name: "", valuesString: "" }],

      skuMatrix: (p.skus || []).map((s) => ({ ...s, id: newRowId("sku") })),
      // Matrix rows came from the DB, not from this session's inputs — the
      // fingerprint is unknown, so the stale indicator stays quiet.
      skuMatrixFingerprint: "",

      variants:
        p.variants && p.variants.length > 0
          ? p.variants.map((v) => ({
              id: newRowId("var"),
              color: v.color,
              image: v.image,
              images: v.images && v.images.length > 0 ? v.images : v.image ? [v.image] : [],
              zoomImage: v.zoomImage || "",
              zoomMap: v.zoomMap || {},
              price:
                v.price !== undefined && v.price !== null
                  ? v.price === ""
                    ? ""
                    : Number(v.price)
                  : "",
              oldPrice: v.oldPrice ?? undefined,
              stock:
                v.stock !== undefined && v.stock !== null
                  ? v.stock === ""
                    ? ""
                    : Number(v.stock)
                  : "",
            }))
          : INITIAL_VARIANTS,

      richDetails:
        p.richDetails && p.richDetails.length > 0
          ? p.richDetails.map((b) => ({ ...b, id: b.id || newRowId("blk") }))
          : [{ id: "blk-initial", type: "paragraph", content: "" }],
      productTabs:
        p.tabs && p.tabs.length > 0
          ? p.tabs.filter((t) => t.content !== "rich_blocks_placeholder").map((t) => ({ ...t, id: newRowId("tab") }))
          : [],

      bundleEnabled:
        typeof p.bundleConfig?.enabled === "boolean"
          ? p.bundleConfig.enabled
          : (p.bundleConfig?.duoDiscount ?? 0) > 0 || (p.bundleConfig?.trioDiscount ?? 0) > 0,
      duoDiscount: p.bundleConfig?.duoDiscount ?? 10,
      trioDiscount: p.bundleConfig?.trioDiscount ?? 15,

      // BNPL
      bnplEnabled: bConfig.enabled ?? false,
      bnplInstallments: bConfig.installments || 4,
      enableKlarna: bConfig.enableKlarna !== false,
      klarnaInstallments: bConfig.klarnaInstallments || 4,
      enableAfterpay: bConfig.enableAfterpay !== false,
      afterpayInstallments: bConfig.afterpayInstallments || 3,
      enableEmi: bConfig.enableEmi !== false,
      emiTenures: bConfig.emiTenures?.length ? bConfig.emiTenures : [3, 6, 12, 24],
      enableCardlessEmi: bConfig.enableCardlessEmi !== false,

      // 3D & Web-AR parameters
      arEnabled: p.arEnabled ?? false,
      arGltfUrlInput: p.arGltfUrl || "",
      arUsdzUrlInput: p.arUsdzUrl || "",
      threeSixtyEnabled: p.threeSixtyEnabled ?? false,
      threeSixtyInput: p.threeSixtyFrames
        ? Array.isArray(p.threeSixtyFrames)
          ? p.threeSixtyFrames.join(", ")
          : String(p.threeSixtyFrames)
        : "",

      // Complete the Look configuration
      mamEnabled: mamParsed?.enabled ?? false,
      mamTitle: mamParsed?.lookTitle || "",
      mamQuote: mamParsed?.lookQuote || "",
      mamImage: mamParsed?.modelImage || "",
      mamDiscount: mamParsed?.discountPercent ?? 8,
      mamSelectedIds: Array.isArray(mamParsed?.itemIds) ? mamParsed.itemIds : [],

      // Personalization & bespoke tailoring (safe fallback to false)
      giftWrapAllowed: p.giftWrapAllowed ?? false,
      monogramAllowed: p.monogramAllowed ?? false,
      monogramX: p.monogramX ?? undefined,
      monogramY: p.monogramY ?? undefined,
      monogramWidth: p.monogramWidth ?? 30,
      monogramRotation: p.monogramRotation ?? 0,
      mtmAllowed: p.mtmAllowed ?? false,

      // Promotional flags
      isFlashSale: p.isFlashSale ?? false,
      isTrending: p.isTrending ?? false,
      isDealOfTheDay: p.isDealOfTheDay ?? false,

      // Cross-sell items
      fbtSelectedIds: parsedFbtIds,
      fbtSearchQuery: "",

      // Outlet allocation and services
      privateServicesEnabled: p.privateServicesEnabled ?? false,
      productOutletStock: parsedOutletStock,
      customTrustBadgesInput: (() => {
        if (!p.customTrustBadges) return [];
        if (Array.isArray(p.customTrustBadges)) return p.customTrustBadges;
        if (typeof p.customTrustBadges === "string") {
          try {
            const parsed = JSON.parse(p.customTrustBadges);
            return Array.isArray(parsed) ? parsed : [];
          } catch {
            return [];
          }
        }
        return [];
      })(),

      // Load Digital Passport
      passportEnabled: passportParsed?.enabled ?? false,
      passportMfgDate: passportParsed?.manufacturingDate || "",
      passportFactory: passportParsed?.factoryLocation || "",
      passportArtisan: passportParsed?.masterArtisan || "",
      passportCertCode: passportParsed?.certificationCode || "",

      // Load GPS Sourcing Map
      sourcingEnabled,
      sourcingStagesInput: sourcingStagesList,

      // Load per-language translation drafts seeded from the base product
      // with stored overrides layered on top.
      productTranslations: buildTranslationDrafts(p),
      translationsEdited: {},
      translationsPanelOpen: false,
      translationsFocusField: "",
      translationsActiveLang: "bn",
    });
  },
}));
