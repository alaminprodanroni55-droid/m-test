// components/admin/translations/editorTypes.ts
// Data rows and base-config shapes used across the translations editors.

import type { LocalizedTranslations } from "@/lib/i18n-content";
import type { CustomTab } from "@/lib/richBlockTranslations";
import type { RichDetailBlock } from "@/types/ecommerce";
export interface HeroSlideRow {
  id: string;
  title: string;
  translations?: LocalizedTranslations | string | null;
}

export interface BlogRow {
  id: string;
  title: string;
  content?: string | null;
  translations?: LocalizedTranslations | string | null;
}

export interface ProductRow {
  id: number;
  title: string;
  richDetails?: RichDetailBlock[] | string | null;
  tabs?: CustomTab[] | string | null;
  translations?: LocalizedTranslations | string | null;
  mixAndMatchConfig?: unknown;
  customTrustBadges?: unknown;
  passportConfig?: unknown;
}

export interface FaqRow {
  id: string;
  question: string;
  translations?: LocalizedTranslations | string | null;
}

export interface LookbookRow {
  id: string;
  title: string;
  translations?: LocalizedTranslations | string | null;
}

export interface StoreSettingRow {
  id: string;
  storeName?: string | null;
  footerBrandDesc?: string | null;
  footerCopyrightText?: string | null;
  footerNavConfig?: unknown;
  headerNavConfig?: unknown;
  trustBadgesConfig?: unknown;
  aboutPageConfig?: unknown;
  faqPageConfig?: unknown;
  contactPageConfig?: unknown;
  privacyPageConfig?: unknown;
  termsPageConfig?: unknown;
  refundPageConfig?: unknown;
  uiStringOverrides?: unknown;
  translations?: LocalizedTranslations | string | null;
}

export interface PrivacySectionBase {
  title?: string;
  body?: string;
}

export interface AboutPillarBase {
  icon?: string;
  title?: string;
  body?: string;
}

export interface FooterNavBaseLink {
  label?: string;
  href?: string;
  openInNewTab?: boolean;
}

export interface FooterNavBaseColumn {
  title?: string;
  links?: FooterNavBaseLink[];
}

export interface HeaderNavBaseSubLink {
  id?: string;
  label?: string;
  href?: string;
  openInNewTab?: boolean;
}

export interface HeaderNavBaseLink extends HeaderNavBaseSubLink {
  children?: HeaderNavBaseSubLink[];
}

export interface TrustBadgeBase {
  label?: string;
  description?: string;
}

export interface PassportBase {
  manufacturingDate?: string;
  factoryLocation?: string;
  masterArtisan?: string;
  certificationCode?: string;
}

export type {
  CustomTab,
  RichDetailBlock,
};
