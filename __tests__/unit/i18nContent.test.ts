// __tests__/unit/i18nContent.test.ts
// Covers the per-language content override resolver used by hero slides,
// products, and blog posts. Ensures fallback behavior, malformed JSON
// tolerance, and the admin field whitelist stay intact.

import {
  localizeText,
  localizeTrustBadgeList,
  localizeStoreTrustBadges,
  localizePassportDetails,
  localizeFooterNav,
  localizeHeaderNav,
  usesTranslations,
  sanitizeTranslationValues,
  TRANSLATABLE_FIELDS,
  STORE_SETTING_TRANSLATION_MODELS,
} from "@/lib/i18n-content";

const slideWithOverrides = {
  title: "Timeless Mastery For The Discerning Few",
  subtitle: "Haute Atelier Heritage",
  ctaText: "Explore Ready-to-Wear",
  translations: {
    bn: { title: "সময়হীন দক্ষতা", ctaText: "কালেকশন দেখুন" },
    ar: { title: "إتقان خالد", subtitle: "" },
  },
};

describe("localizeText resolver", () => {
  it("returns the base string for English regardless of overrides", () => {
    expect(localizeText(slideWithOverrides, "en", "title", slideWithOverrides.title)).toBe(
      slideWithOverrides.title
    );
    expect(localizeText(slideWithOverrides, "", "title", slideWithOverrides.title)).toBe(
      slideWithOverrides.title
    );
  });

  it("returns the Bengali override when present", () => {
    expect(localizeText(slideWithOverrides, "bn", "title", slideWithOverrides.title)).toBe(
      "সময়হীন দক্ষতা"
    );
    expect(localizeText(slideWithOverrides, "bn", "ctaText", slideWithOverrides.ctaText)).toBe(
      "কালেকশন দেখুন"
    );
  });

  it("falls back when the override field is empty or missing", () => {
    expect(localizeText(slideWithOverrides, "ar", "subtitle", "Haute Atelier Heritage")).toBe(
      "Haute Atelier Heritage"
    );
    expect(localizeText(slideWithOverrides, "ar", "ctaText", "Explore")).toBe("Explore");
  });

  it("tolerates JSON-encoded translations strings", () => {
    const encoded = { ...slideWithOverrides, translations: JSON.stringify(slideWithOverrides.translations) };
    expect(localizeText(encoded, "bn", "title", slideWithOverrides.title)).toBe("সময়হীন দক্ষতা");
  });

  it("tolerates null, malformed, and wrongly-typed translations", () => {
    expect(localizeText({ title: "A" }, "bn", "title", "A")).toBe("A");
    expect(localizeText({ translations: "not json" }, "bn", "title", "A")).toBe("A");
    expect(localizeText({ translations: [1, 2] }, "bn", "title", "A")).toBe("A");
    expect(localizeText({ translations: { bn: "nope" } }, "bn", "title", "A")).toBe("A");
    expect(localizeText(null, "bn", "title", "A")).toBe("A");
  });

  it("resolves the full-article content override including serialized blocks", () => {
    const translatedBlocks = JSON.stringify([
      { type: "title", content: "\u09b8\u09cd\u09ac\u09be\u0995\u09cd\u09b7\u09a4\u09b0 \u0985\u09a7\u09cd\u09af\u09be\u09af\u09bc" },
      { type: "paragraph", content: "\u09aa\u09cd\u09b0\u09a4\u09bf\u099f\u09bf \u09aa\u09cb\u09b6\u09be\u0995 \u0995\u09be\u0981\u099a\u09be \u09b8\u09bf\u09b2\u09cd\u0995 \u09a6\u09bf\u09df\u09c7 \u09b6\u09c1\u09b0\u09c1 \u09b9\u09af\u09bc\u0964" },
    ]);
    const post = {
      content: '[{"type":"title","content":"The Making of a Signature Piece"}]',
      translations: { bn: { content: translatedBlocks } },
    };
    expect(localizeText(post, "bn", "content", post.content)).toBe(translatedBlocks);
    expect(localizeText(post, "en", "content", post.content)).toBe(post.content);
  });

  it("falls back to the base article body when the content override is empty", () => {
    const post = { content: "Base body", translations: { bn: { content: "" } } };
    expect(localizeText(post, "bn", "content", post.content)).toBe("Base body");
  });

  it("resolves the Complete the Look title and designer quote overrides", () => {
    const product = {
      mixAndMatchConfig: { enabled: true, lookTitle: "The Florence Editorial Look", lookQuote: "Styled by our masters." },
      translations: {
        bn: { mamTitle: "ফ্লোরেন্স এডিটোরিয়াল লুক", mamQuote: "আমাদের মাস্টারদের দ্বারা স্টাইল করা।" },
      },
    };
    expect(localizeText(product, "bn", "mamTitle", product.mixAndMatchConfig.lookTitle)).toBe(
      "ফ্লোরেন্স এডিটোরিয়াল লুক"
    );
    expect(localizeText(product, "ar", "mamQuote", product.mixAndMatchConfig.lookQuote)).toBe(
      product.mixAndMatchConfig.lookQuote
    );
  });
});

describe("structured content overrides", () => {
  it("merges translated badge list entries by index and keeps base metadata", () => {
    const badges = [
      { id: "tb-1", iconName: "ShieldCheck", label: "Guaranteed Checkout", description: "256-bit SSL encrypted", customLogoUrl: "" },
      { id: "tb-2", iconName: "Truck", label: "Insured Delivery", description: "Complimentary express shipping", customLogoUrl: "" },
    ];
    const product = {
      customTrustBadges: badges,
      translations: {
        bn: {
          customTrustBadges: JSON.stringify([
            { label: "নিশ্চিত চেকআউট", description: "256-বিট এনক্রিপ্টেড" },
            { label: "বিমাবদ্ধ ডেলিভারি", description: "" },
          ]),
        },
      },
    };
    const localized = localizeTrustBadgeList(product, "bn", badges);
    expect(localized[0]).toMatchObject({ label: "নিশ্চিত চেকআউট", description: "256-বিট এনক্রিপ্টেড", id: "tb-1" });
    expect(localized[1]).toMatchObject({ label: "বিমাবদ্ধ ডেলিভারি", description: "Complimentary express shipping" });
  });

  it("returns the base badges untouched for English, malformed JSON, or missing overrides", () => {
    const badges = [{ label: "Easy Returns", description: "14-day returns" }];
    expect(localizeTrustBadgeList({ translations: { bn: { customTrustBadges: "nope" } } }, "bn", badges)).toEqual(badges);
    expect(localizeTrustBadgeList({ translations: { bn: {} } }, "bn", badges)).toEqual(badges);
    expect(localizeTrustBadgeList({ translations: { bn: { customTrustBadges: "[]" } } }, "bn", badges)).toEqual(badges);
  });

  it("merges translated passport details field by field", () => {
    const details = {
      manufacturingDate: "May 14, 2026",
      factoryLocation: "Maison Main Atelier #04, Florence, Italy",
      masterArtisan: "Artisan Alessandro Rossi",
      certificationCode: "GOTS-AUTHENTIC-8912",
    };
    const product = {
      passportConfig: details,
      translations: {
        bn: {
          passport: JSON.stringify({ factoryLocation: "ফ্লোরেন্স, ইতালি" }),
        },
      },
    };
    const localized = localizePassportDetails(product, "bn", details);
    expect(localized).toEqual({
      manufacturingDate: "May 14, 2026",
      factoryLocation: "ফ্লোরেন্স, ইতালি",
      masterArtisan: "Artisan Alessandro Rossi",
      certificationCode: "GOTS-AUTHENTIC-8912",
    });
    expect(localizePassportDetails(product, "en", details)).toEqual(details);
    expect(localizePassportDetails({ translations: { bn: { passport: "nope" } } }, "bn", details)).toEqual(details);
  });

  it("resolves the lookbook title, description and designer note overrides", () => {
    const look = {
      id: "look-1",
      title: "Autumn Editorial",
      description: "A curated selection for the season.",
      translations: {
        bn: {
          title: "শরৎ সম্পাদনা",
          description: "এই মৌসুমের জন্য বাছাই করা সংগ্রহ।",
          designerNote: "প্রতিটি থ্রেডে ধৈর্য।",
        },
      },
    };
    expect(localizeText(look, "bn", "title", look.title)).toBe("শরৎ সম্পাদনা");
    expect(localizeText(look, "bn", "description", look.description)).toBe("এই মৌসুমের জন্য বাছাই করা সংগ্রহ।");
    expect(localizeText(look, "bn", "designerNote", "")).toBe("প্রতিটি থ্রেডে ধৈর্য।");
    expect(localizeText(look, "en", "title", look.title)).toBe(look.title);
  });

  it("resolves the FAQ question and answer overrides", () => {
    const faq = {
      id: "faq-1",
      question: "What is your return policy?",
      answer: "Complimentary returns within 14 days.",
      translations: {
        bn: {
          question: "রিটার্ন পলিসি কী?",
          answer: "১৪ দিনের মধ্যে বিনামূল্যে রিটার্ন।",
        },
      },
    };
    expect(localizeText(faq, "bn", "question", faq.question)).toBe("রিটার্ন পলিসি কী?");
    expect(localizeText(faq, "bn", "answer", faq.answer)).toBe("১৪ দিনের মধ্যে বিনামূল্যে রিটার্ন।");
    expect(localizeText(faq, "en", "question", faq.question)).toBe(faq.question);
    expect(localizeText(faq, "ar", "answer", faq.answer)).toBe(faq.answer);
  });

  it("resolves the video banner title, subtitle and button overrides", () => {
    const settings = {
      craftsmanshipTitle: "Craftsmanship & Heritage",
      craftsmanshipSubtitle: "Every stitch tells a story of patience, precision, and passion.",
      craftsmanshipCtaText: "Discover Our Artisanal Roots",
      translations: {
        bn: {
          craftsmanshipTitle: "শিল্পকৌশল ও ঐতিহ্য",
          craftsmanshipCtaText: "আমাদের শিল্পসূত্র দেখুন",
        },
      },
    };
    expect(localizeText(settings, "bn", "craftsmanshipTitle", settings.craftsmanshipTitle)).toBe("শিল্পকৌশল ও ঐতিহ্য");
    expect(localizeText(settings, "bn", "craftsmanshipSubtitle", settings.craftsmanshipSubtitle)).toBe(
      settings.craftsmanshipSubtitle
    );
    expect(localizeText(settings, "bn", "craftsmanshipCtaText", settings.craftsmanshipCtaText)).toBe("আমাদের শিল্পসূত্র দেখুন");
    expect(localizeText(settings, "en", "craftsmanshipTitle", settings.craftsmanshipTitle)).toBe(settings.craftsmanshipTitle);
  });

  it("merges translated universal store trust badges by index and keeps ids and icons", () => {
    const badges = [
      { id: "secure", iconName: "Lock", label: "Guaranteed Checkout", description: "256-bit SSL encrypted & secure", customLogoUrl: null },
      { id: "shipping", iconName: "Truck", label: "Insured Delivery", description: "Complimentary express shipping", customLogoUrl: null },
    ];
    const settings = {
      trustBadgesConfig: JSON.stringify(badges),
      translations: {
        bn: {
          trustBadgesConfig: JSON.stringify([
            { label: "নিশ্চিত চেকআউট", description: "২৫৬-বিট এনক্রিপ্টেড" },
            { label: "বিমাবদ্ধ ডেলিভারি", description: "" },
          ]),
        },
      },
    };
    const localized = localizeStoreTrustBadges(settings, "bn", badges);
    expect(localized[0]).toMatchObject({ label: "নিশ্চিত চেকআউট", description: "২৫৬-বিট এনক্রিপ্টেড", id: "secure", iconName: "Lock", customLogoUrl: null });
    expect(localized[1]).toMatchObject({ label: "বিমাবদ্ধ ডেলিভারি", description: "Complimentary express shipping", iconName: "Truck" });
    expect(localizeStoreTrustBadges(settings, "en", badges)).toEqual(badges);
    expect(localizeStoreTrustBadges({ translations: { bn: { trustBadgesConfig: "nope" } } }, "bn", badges)).toEqual(badges);
  });

  it("merges translated header navigation labels and sub-menus by index and keeps hrefs", () => {
    const links = [
      { id: "nav-1", label: "Our Story", href: "/about", openInNewTab: false },
      { id: "nav-2", label: "Collections", href: "/shop", openInNewTab: false, children: [
        { id: "nav-2-1", label: "Men's Tailoring", href: "/shop?c=men", openInNewTab: false },
      ] },
    ];
    const settings = {
      headerNavConfig: JSON.stringify(links),
      translations: {
        bn: {
          headerNavConfig: JSON.stringify([
            { label: "আমাদের গল্প" },
            { label: "সংগ্রহ", children: [{ label: "পুরুষদের পোশাক" }] },
          ]),
        },
      },
    };
    const localized = localizeHeaderNav(settings, "bn", links);
    expect(localized[0]).toMatchObject({ label: "আমাদের গল্প", href: "/about", id: "nav-1" });
    expect(localized[1]).toMatchObject({ label: "সংগ্রহ", href: "/shop" });
    expect(localized[1].children![0]).toMatchObject({ label: "পুরুষদের পোশাক", href: "/shop?c=men", id: "nav-2-1" });
    expect(localizeHeaderNav(settings, "en", links)).toEqual(links);
    expect(localizeHeaderNav({ translations: { bn: { headerNavConfig: "nope" } } }, "bn", links)).toEqual(links);
  });

  it("merges translated footer navigation columns by index and keeps hrefs", () => {
    const columns = [
      { title: "Explore", links: [
        { label: "Shop", href: "/shop", openInNewTab: false },
        { label: "Our Story", href: "/about", openInNewTab: true },
      ] },
      { title: "Services", links: [{ label: "Contact Support", href: "/contact" }] },
    ];
    const settings = {
      footerNavConfig: JSON.stringify(columns),
      translations: {
        bn: {
          footerNavConfig: JSON.stringify([
            { title: "ঘুরে দেখুন", links: [
              { label: "শপ", href: "/shop" },
              { label: "আমাদের গল্প", href: "/about" },
            ] },
            { title: "সার্ভিস", links: [{ label: "সাপোর্টে যোগাযোগ", href: "/contact" }] },
          ]),
        },
      },
    };
    const localized = localizeFooterNav(settings, "bn", columns);
    expect(localized[0].title).toBe("ঘুরে দেখুন");
    expect(localized[0].links[0]).toMatchObject({ label: "শপ", href: "/shop" });
    expect(localized[0].links[1]).toMatchObject({ label: "আমাদের গল্প", href: "/about", openInNewTab: true });
    expect(localized[1].links[0]).toMatchObject({ label: "সাপোর্টে যোগাযোগ", href: "/contact" });
    expect(localizeFooterNav(settings, "en", columns)).toEqual(columns);
    expect(localizeFooterNav({ translations: { bn: { footerNavConfig: "nope" } } }, "bn", columns)).toEqual(columns);
  });

  it("resolves the footer brand bio and copyright overrides", () => {
    const settings = {
      footerBrandDesc: "Established on patience and precision.",
      footerCopyrightText: "reserves. All rights protected.",
      translations: {
        bn: { footerBrandDesc: "ধৈর্য ও নিখুঁততার ভিত্তিতে প্রতিষ্ঠিত।" },
      },
    };
    expect(localizeText(settings, "bn", "footerBrandDesc", settings.footerBrandDesc)).toBe(
      "ধৈর্য ও নিখুঁততার ভিত্তিতে প্রতিষ্ঠিত।"
    );
    expect(localizeText(settings, "bn", "footerCopyrightText", settings.footerCopyrightText)).toBe(
      settings.footerCopyrightText
    );
  });
});

describe("language gate and field whitelist", () => {
  it("only engages translations for bn and ar", () => {
    expect(usesTranslations("bn")).toBe(true);
    expect(usesTranslations("ar")).toBe(true);
    expect(usesTranslations("en")).toBe(false);
    expect(usesTranslations(undefined)).toBe(false);
    expect(usesTranslations("fr")).toBe(false);
  });

  it("keeps whitelisted fields aligned with the resolver output", () => {
    expect(Object.keys(TRANSLATABLE_FIELDS)).toEqual(["heroSlide", "blogPost", "product", "lookbook", "faq", "footerConfig", "headerNav", "trustBadges", "videoBanner", "aboutPage", "faqPage", "contactPage", "privacyPage", "termsPage", "refundPage", "outlet", "gatewayConfig", "campaignConfig", "categoryConfig", "newsletter", "paymentMethod", "sizeChart", "storeSetting"]);
    expect(TRANSLATABLE_FIELDS.blogPost).toEqual(["title", "excerpt", "content"]);
    expect(TRANSLATABLE_FIELDS.product).toEqual([
      "title",
      "details",
      "care",
      "category",
      "badgeText",
      "richDetails",
      "tabs",
      "mamTitle",
      "mamQuote",
      "customTrustBadges",
      "passport",
      "sourcing",
    ]);
    TRANSLATABLE_FIELDS.heroSlide.forEach((field) =>
      expect(localizeText(slideWithOverrides, "bn", field, `base-${field}`)).toBeTruthy()
    );
    expect(TRANSLATABLE_FIELDS.outlet).toEqual(["name", "city", "address"]);
    expect(TRANSLATABLE_FIELDS.categoryConfig).toEqual(["categoryCustomConfig"]);
    expect(TRANSLATABLE_FIELDS.paymentMethod).toEqual(["name", "instructions"]);
    expect(TRANSLATABLE_FIELDS.sizeChart).toEqual(["instructions"]);
    expect(STORE_SETTING_TRANSLATION_MODELS.has("categoryConfig")).toBe(true);
    expect(STORE_SETTING_TRANSLATION_MODELS.has("paymentMethod")).toBe(false);
    expect(STORE_SETTING_TRANSLATION_MODELS.has("sizeChart")).toBe(false);
  });

  describe("outlet translations", () => {
    const outlet = {
      id: "outlet-1",
      name: "Maison Gulshan Atelier",
      city: "Dhaka",
      address: "Road 11, Block D, Gulshan 1, Dhaka 1212",
      translations: {
        bn: {
          name: "\u09ae\u09c7\u09b8\u09a8 \u0997\u09c1\u09b2\u09b6\u09a8 \u0986\u099f\u09c7\u09b2\u09bf\u09df\u09c7",
          city: "\u09a2\u09be\u0995\u09be",
          address: "", // cleared override must fall back to the base address
        },
        ar: { name: "\u0645\u064a\u0632\u0648\u0646 \u063a\u0644\u0634\u0627\u0646" },
      },
    };

    it("localizes the outlet name and city per language", () => {
      expect(localizeText(outlet, "bn", "name", outlet.name)).toBe("\u09ae\u09c7\u09b8\u09a8 \u0997\u09c1\u09b2\u09b6\u09a8 \u0986\u099f\u09c7\u09b2\u09bf\u09df\u09c7");
      expect(localizeText(outlet, "bn", "city", outlet.city)).toBe("\u09a2\u09be\u0995\u09be");
      expect(localizeText(outlet, "ar", "name", outlet.name)).toBe("\u0645\u064a\u0632\u0648\u0646 \u063a\u0644\u0634\u0627\u0646");
    });

    it("falls back to the base fields for missing or cleared overrides", () => {
      expect(localizeText(outlet, "bn", "address", outlet.address)).toBe(outlet.address);
      expect(localizeText(outlet, "ar", "city", outlet.city)).toBe(outlet.city);
      expect(localizeText(outlet, "en", "name", outlet.name)).toBe(outlet.name);
    });
  });

  describe("gateway translations", () => {
    const settings = {
      id: "store-config-default",
      onlinePaymentTitle: "Card & Online Payment",
      onlinePaymentMethodsText: "Visa, Mastercard, Amex, PayPal, Apple Pay",
      translations: {
        bn: {
          onlinePaymentTitle: "কার্ড ও অনলাইন পেমেন্ট",
          bnplEmiBanks: "মেসন রিজার্ভ প্রাইভেট কার্ড\nএপেক্স ট্রাস্ট কমার্শিয়াল ব্যাংক",
        },
        ar: { onlinePaymentTitle: "الدفع بالبطاقة" },
      },
    };

    it("localizes the gateway button label and channels text per language", () => {
      expect(localizeText(settings, "bn", "onlinePaymentTitle", settings.onlinePaymentTitle)).toBe("কার্ড ও অনলাইন পেমেন্ট");
      expect(localizeText(settings, "ar", "onlinePaymentTitle", settings.onlinePaymentTitle)).toBe("الدفع بالبطاقة");
    });

    it("falls back to the base fields for missing overrides", () => {
      expect(localizeText(settings, "bn", "onlinePaymentMethodsText", settings.onlinePaymentMethodsText)).toBe(settings.onlinePaymentMethodsText);
      expect(localizeText(settings, "en", "onlinePaymentTitle", settings.onlinePaymentTitle)).toBe(settings.onlinePaymentTitle);
    });

    it("keeps the bank list override readable as a newline string", () => {
      const override = localizeText(settings, "bn", "bnplEmiBanks", "");
      expect(override.split("\n")).toHaveLength(2);
      expect(override.split("\n")[0]).toBe("মেসন রিজার্ভ প্রাইভেট কার্ড");
    });
  });

  describe("campaign translations", () => {
    const settings = {
      id: "store-config-default",
      translations: {
        bn: {
          flashTitle: "ফ্ল্যাশ সেল",
          flashBadge: "সীমিত প্রাইভেট সিলেকশন",
          dealBadge: "আজকের ডিল",
        },
        ar: { flashTitle: "العرض السريع" },
      },
    };

    it("localizes the flash sale title and badges per language", () => {
      expect(localizeText(settings, "bn", "flashTitle", "Flash Sale")).toBe("ফ্ল্যাশ সেল");
      expect(localizeText(settings, "bn", "flashBadge", "Limited Private Selection")).toBe("সীমিত প্রাইভেট সিলেকশন");
      expect(localizeText(settings, "bn", "dealBadge", "Deal of the Day")).toBe("আজকের ডিল");
      expect(localizeText(settings, "ar", "flashTitle", "Flash Sale")).toBe("العرض السريع");
    });

    it("falls back to the base text for missing or cleared overrides", () => {
      expect(localizeText(settings, "ar", "dealBadge", "Deal of the Day")).toBe("Deal of the Day");
      expect(localizeText(settings, "en", "flashTitle", "Flash Sale")).toBe("Flash Sale");
    });
  });

  describe("category translations", () => {
    const bnConfig = JSON.stringify([
      { categoryName: "Jewelry", customTitle: "গহনা সংগ্রহ" },
      { categoryName: "watches", customTitle: "ঘড়ি" },
    ]);
    const settings = {
      id: "store-config-default",
      translations: {
        bn: { categoryCustomConfig: bnConfig },
        ar: {
          categoryCustomConfig: JSON.stringify([
            { categoryName: "Jewelry", customTitle: "المجوهرات" },
          ]),
        },
      },
    };

    const localizedTitles = (lang: "bn" | "ar") => {
      const raw = localizeText(settings, lang, "categoryCustomConfig", "");
      const map = new Map<string, string>();
      if (!raw) return map;
      const parsed = JSON.parse(raw) as Array<{ categoryName: string; customTitle: string }>;
      for (const item of parsed) {
        if (item.categoryName && item.customTitle) {
          map.set(item.categoryName.trim().toLowerCase(), item.customTitle.trim());
        }
      }
      return map;
    };

    it("delivers per-language custom display titles for the category showcase", () => {
      const bnTitles = localizedTitles("bn");
      expect(bnTitles.get("jewelry")).toBe("গহনা সংগ্রহ");
      expect(bnTitles.get("watches")).toBe("ঘড়ি");
      expect(localizedTitles("ar").get("jewelry")).toBe("المجوهرات");
    });

    it("falls back to the base title for missing or cleared overrides", () => {
      const bnTitles = localizedTitles("bn");
      expect(bnTitles.get("leather goods") ?? "Leather Goods").toBe("Leather Goods");
      expect(localizeText(settings, "en", "categoryCustomConfig", "")).toBe("");
    });

    it("tolerates malformed JSON the same way as the storefront resolver", () => {
      const malformed = { id: "store-config-default", translations: { bn: { categoryCustomConfig: "{not-json" } } };
      const raw = localizeText(malformed, "bn", "categoryCustomConfig", "");
      const map = new Map<string, string>();
      try {
        const parsed = JSON.parse(raw || "");
        for (const item of Array.isArray(parsed) ? parsed : []) {
          if (item?.categoryName && item?.customTitle) {
            map.set(item.categoryName.trim().toLowerCase(), item.customTitle.trim());
          }
        }
      } catch {
        expect(map.size).toBe(0);
      }
      expect(map.size).toBe(0);
    });
  });

  it("keeps cleared (empty) values so a save removes the stored override", () => {
    const clean = sanitizeTranslationValues("faq", {
      question: "   ",
      answer: "\u09e7\u09ea \u09a6\u09bf\u09a8\u09c7\u09b0 \u09ae\u09a7\u09cd\u09af\u09c7 \u09ab\u09cd\u09b0\u09c0 \u09b0\u09bf\u099f\u09be\u09b0\u09cd\u09a8\u0964",
      rogue: "not whitelisted",
    });
    expect(clean).toEqual({
      question: "",
      answer: "\u09e7\u09ea \u09a6\u09bf\u09a8\u09c7\u09b0 \u09ae\u09a7\u09cd\u09af\u09c7 \u09ab\u09cd\u09b0\u09c0 \u09b0\u09bf\u099f\u09be\u09b0\u09cd\u09a8\u0964",
    });
    expect(localizeText({ translations: { bn: clean } }, "bn", "question", "What is your return policy?")).toBe(
      "What is your return policy?"
    );
    expect(localizeText({ translations: { bn: clean } }, "bn", "answer", "Base answer")).toBe(
      "\u09e7\u09ea \u09a6\u09bf\u09a8\u09c7\u09b0 \u09ae\u09a7\u09cd\u09af\u09c7 \u09ab\u09cd\u09b0\u09c0 \u09b0\u09bf\u099f\u09be\u09b0\u09cd\u09a8\u0964"
    );
  });

  it("caps cleared and surviving values at the field length limit", () => {
    const clean = sanitizeTranslationValues("storeSetting", { craftsmanshipTitle: " x ".repeat(3000) });
    expect(clean.craftsmanshipTitle!.length).toBeLessThanOrEqual(5000);
    expect(clean.footerBrandDesc).toBeUndefined();
  });

  it("scopes each store section model to its own fields", () => {
    expect(STORE_SETTING_TRANSLATION_MODELS.has("footerConfig")).toBe(true);
    expect(STORE_SETTING_TRANSLATION_MODELS.has("headerNav")).toBe(true);
    expect(STORE_SETTING_TRANSLATION_MODELS.has("trustBadges")).toBe(true);
    expect(STORE_SETTING_TRANSLATION_MODELS.has("videoBanner")).toBe(true);
    expect(STORE_SETTING_TRANSLATION_MODELS.has("aboutPage")).toBe(true);
    expect(STORE_SETTING_TRANSLATION_MODELS.has("faqPage")).toBe(true);
    expect(STORE_SETTING_TRANSLATION_MODELS.has("contactPage")).toBe(true);
    expect(STORE_SETTING_TRANSLATION_MODELS.has("privacyPage")).toBe(true);
    expect(STORE_SETTING_TRANSLATION_MODELS.has("termsPage")).toBe(true);
    expect(STORE_SETTING_TRANSLATION_MODELS.has("refundPage")).toBe(true);
    expect(STORE_SETTING_TRANSLATION_MODELS.has("product")).toBe(false);
    expect(sanitizeTranslationValues("aboutPage", { aboutRootsTitle: " গল্প " })).toEqual({ aboutRootsTitle: "গল্প" });
    expect(sanitizeTranslationValues("faqPage", { faqKicker: "  প্রশ্ন  ", rogue: "nope" })).toEqual({ faqKicker: "প্রশ্ন" });
    expect(sanitizeTranslationValues("footerConfig", { aboutRootsTitle: " গল্প " })).toEqual({});
  });

  it("registers the newsletter model as a store-setting section with its own fields", () => {
    expect(STORE_SETTING_TRANSLATION_MODELS.has("newsletter")).toBe(true);
    expect(TRANSLATABLE_FIELDS.newsletter).toEqual([
      "newsletterTitle",
      "newsletterSubtitle",
      "newsletterDesc",
      "newsletterCtaText",
    ]);
  });

  it("sanitizes newsletter translation values with the newsletter whitelist and caps", () => {
    const clean = sanitizeTranslationValues("newsletter", {
      newsletterTitle: "  বিশেষ সাবস্ক্রিপশন অফার  ",
      newsletterCtaText: " এখনই যোগ দিন ",
      rogueField: "nope",
    });
    expect(clean).toEqual({
      newsletterTitle: "বিশেষ সাবস্ক্রিপশন অফার",
      newsletterCtaText: "এখনই যোগ দিন",
    });

    const capped = sanitizeTranslationValues("newsletter", {
      newsletterDesc: " x ".repeat(900),
    });
    expect(capped.newsletterDesc!.length).toBeLessThanOrEqual(2000);
  });

  it("resolves newsletter overrides per language and falls back to the English base", () => {
    const settings = {
      newsletterTitle: "Unlock 10% Off Your First Order",
      translations: {
        bn: { newsletterTitle: "প্রথম অর্ডারে ১০% ছাড়", newsletterCtaText: "" },
      },
    };
    expect(localizeText(settings, "bn", "newsletterTitle", "")).toBe("প্রথম অর্ডারে ১০% ছাড়");
    expect(localizeText(settings, "bn", "newsletterCtaText", "Claim Discount")).toBe("Claim Discount");
    expect(localizeText(settings, "en", "newsletterTitle", "Unlock 10% Off Your First Order")).toBe(
      "Unlock 10% Off Your First Order"
    );
  });
});
