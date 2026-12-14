// components/admin/translations/editorConfig.ts
// Entity registry, editable languages, and field/banner label maps shared by
// the translations editors.

import type { TranslatableModel, LocalizedTranslations } from "@/lib/i18n-content";
import {
  TRANSLATABLE_FIELDS
} from "@/lib/i18n-content";
import type { RichDetailBlock } from "@/types/ecommerce";
const MODEL_ENTITIES: Array<{ model: TranslatableModel; key: string; label: string; fields: string[] }> = [
  { model: "heroSlide", key: "heroSlide", label: "Hero Slides", fields: TRANSLATABLE_FIELDS.heroSlide },
  { model: "blogPost", key: "blogPost", label: "Journal Posts", fields: TRANSLATABLE_FIELDS.blogPost },
  { model: "lookbook", key: "lookbook", label: "Maison Lookbook", fields: TRANSLATABLE_FIELDS.lookbook },
  { model: "faq", key: "faq", label: "FAQ", fields: TRANSLATABLE_FIELDS.faq },
  { model: "headerNav", key: "headerNav", label: "Header Navigation", fields: TRANSLATABLE_FIELDS.headerNav },
  { model: "trustBadges", key: "trustBadges", label: "Trust Badges", fields: TRANSLATABLE_FIELDS.trustBadges },
  { model: "videoBanner", key: "videoBanner", label: "Video Banner", fields: TRANSLATABLE_FIELDS.videoBanner },
  { model: "aboutPage", key: "aboutPage", label: "About Page", fields: TRANSLATABLE_FIELDS.aboutPage },
  { model: "faqPage", key: "faqPage", label: "FAQ Page", fields: TRANSLATABLE_FIELDS.faqPage },
  { model: "contactPage", key: "contactPage", label: "Contact Page", fields: TRANSLATABLE_FIELDS.contactPage },
  { model: "privacyPage", key: "privacyPage", label: "Privacy Page", fields: TRANSLATABLE_FIELDS.privacyPage },
  { model: "termsPage", key: "termsPage", label: "Terms Page", fields: TRANSLATABLE_FIELDS.termsPage },
  { model: "refundPage", key: "refundPage", label: "Refund Page", fields: TRANSLATABLE_FIELDS.refundPage },
  { model: "newsletter", key: "newsletter", label: "VIP Newsletter", fields: TRANSLATABLE_FIELDS.newsletter },
];

const FIELD_LABELS: Record<string, string> = {
  title: "Title",
  subtitle: "Subtitle",
  ctaText: "Button Label",
  excerpt: "Excerpt",
  content: "Article Body",
  details: "Details",
  care: "Care Instructions",
  richDetails: "Premium Specs Layout (Blocks)",
  tabs: "Custom & Dynamic Tabs",
  mamTitle: "Look Title (Complete the Look)",
  mamQuote: "Designer Note / Quote",
  customTrustBadges: "Product-Specific Trust Badges",
  passport: "Digital Passport & Blockchain Provenance",
  footerBrandDesc: "Footer Brand Bio Description",
  footerCopyrightText: "Bottom Copyright Tagline Text",
  footerNavConfig: "Navigation Link Columns",
  headerNavConfig: "Header & Mobile Navigation",
  newsletterTitle: "Newsletter Main Headline Title",
  newsletterSubtitle: "Newsletter Section Subtitle / Badge",
  newsletterDesc: "Newsletter Description",
  newsletterCtaText: "Newsletter Button Label Text",
  trustBadgesConfig: "Universal Store Trust Badges",
  craftsmanshipTitle: "Video Banner Title",
  craftsmanshipSubtitle: "Video Banner Subtitle",
  craftsmanshipCtaText: "Video Banner Button Text",
  aboutEstablished: "About Page — Established Kicker",
  aboutStoryTitle: "About Page — Story Headline",
  aboutHeroImageAlt: "About Page — Hero Image Alt Text",
  aboutRootsKicker: "About Page — Roots Kicker",
  aboutRootsTitle: "About Page — Roots Title",
  aboutRootsP1: "About Page — Roots Paragraph 1",
  aboutRootsP2: "About Page — Roots Paragraph 2",
  aboutPillarsConfig: "About Page — Brand Pillars",
  faqKicker: "FAQ Page — Kicker",
  faqTitle: "FAQ Page — Title",
  contactKicker: "Contact Page — Kicker",
  contactTitle: "Contact Page — Title",
  contactAtelierHeading: "Contact Page — Info Card Heading",
  contactHoursValue: "Contact Page — Concierge Hours",
  contactFormTitle: "Contact Page — Form Heading",
  privacyKicker: "Privacy Page — Kicker",
  privacyTitle: "Privacy Page — Title",
  privacySectionsConfig: "Privacy Page — Policy Sections",
  termsKicker: "Terms Page — Kicker",
  termsTitle: "Terms Page — Title",
  termsSectionsConfig: "Terms Page — Policy Sections",
  refundKicker: "Refund Page — Kicker",
  refundTitle: "Refund Page — Title",
  refundSectionsConfig: "Refund Page — Policy Sections",
  designerNote: "Designer Note / Quote",
  description: "Description",
  question: "Question",
  answer: "Answer",
};

const BLOCK_TYPE_LABELS: Record<RichDetailBlock["type"], string> = {
  title: "Section Title",
  paragraph: "Paragraph",
  bullet: "Bullet List",
  warning: "Quote (legacy)",
  quote: "Quote",
  image: "Image (shared media)",
  video: "Video (shared media)",
};

function toEntries(raw: LocalizedTranslations | string | null | undefined) {
  if (!raw) return null;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as LocalizedTranslations;
    } catch {
      return null;
    }
  }
  return raw;
}

export { MODEL_ENTITIES, FIELD_LABELS, BLOCK_TYPE_LABELS, toEntries };
