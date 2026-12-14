// types/ecommerce.ts
/**
 * Core E-Commerce Domain Models
 * Contains product, variant, cart, shipping, and checkout data structures.
 */

import type { LocalizedTranslations } from "@/lib/i18n-content";
import type { CustomLanguageConfig } from "@/lib/custom-languages";

export interface Variant {
  color: string;
  image: string;
  images?: string[];
  zoomImage?: string | null;
  zoomMap?: Record<string, string>;
  zoomImages?: string[];
  price?: number | "";
  oldPrice?: number | null;
  stock?: number | "";
}

export interface RichDetailBlock {
  // `"quote"` is what the blog editor saves; `"warning"` is the legacy
  // variant used by older seeded content — both render as a callout.
  type: "title" | "paragraph" | "bullet" | "warning" | "quote" | "image" | "video";
  content: string;
  bullets?: string[];
  id?: string;
}

export interface RichCareBlock {
  title: string;
  description: string;
}

export interface BundleDiscountConfig {
  enabled?: boolean;
  duoDiscount: number; 
  trioDiscount: number; 
}

export interface FbtConfig {
  productIds: number[]; 
  discount?: number; 
}

export interface ProductAttribute {
  name: string;
  values: string[];
}

export interface ProductSKU {
  id?: string;
  skuCode: string;
  color: string;
  specs: Record<string, string>; 
  price: number;
  oldPrice?: number;
  stock: number;
}

export interface SizeChartTemplate {
  id: string;                    
  name: string;                  
  headers: string[];             
  rows: Record<string, string>[];
  guideImage?: string;
  instructions?: string;
  translations?: Record<string, unknown> | string | null;
}

export interface BnplConfig {
  enabled: boolean;
  enableKlarna?: boolean;
  klarnaInstallments?: number; // e.g. 2, 3, 4 bi-weekly
  enableAfterpay?: boolean;
  afterpayInstallments?: number; // e.g. 2, 3, 4 monthly
  enableEmi?: boolean;
  emiTenures?: number[]; // e.g. [3, 6, 12, 24]
  enableCardlessEmi?: boolean;
  cardlessTenures?: number[]; // e.g. [3, 6]
  installments?: number; // backward compatibility
}

export interface PassportConfig {
  enabled?: boolean;
  manufacturingDate?: string;
  factoryLocation?: string;
  masterArtisan?: string;
  certificationCode?: string;
  sourcingOrigin?: string;
}

export interface MixAndMatchConfig {
  enabled: boolean;
  lookTitle: string;
  lookQuote: string;
  modelImage: string;
  itemIds: number[];
  discountPercent: number;
}

export interface TrustBadgeItem {
  id: string;
  iconName: string;
  label: string;
  description?: string;
  customLogoUrl?: string | null;
}

export interface OutletStockItem {
  outletId: string;
  outletName: string;
  stock: number;
}

export interface StoreOutlet {
  id: string;
  name: string;
  city: string;
  address: string;
  phone?: string | null;
  lat: number;
  lng: number;
  enabled: boolean;
  translations?: unknown;
  createdAt?: string | Date;
  distanceKm?: number;
  distanceText?: string;
}

export interface ShippingZone {
  id: string;
  regionName: string;
  taxRate: number;
  shippingCharge: number;
  deliveryDaysMin?: number;
  deliveryDaysMax?: number;
}

export interface SourcingStage {
  id?: string;
  phase: string;
  location: string;
  coordinates: string;
  artisan: string;
  carbonOffset: string;
  details: string;
  mapX?: number;
  mapY?: number;
  lat?: number;
  lng?: number;
}

export interface EmailConfig {
  provider?: "resend" | "smtp" | "none" | string;
  resendApiKey?: string;
  resendApiKeyConfigured?: boolean;
  smtpHost?: string;
  smtpPort?: number;
  smtpSecure?: boolean;
  smtpUser?: string;
  smtpPassword?: string;
  smtpPasswordConfigured?: boolean;
  fromName?: string;
  fromAddress?: string;
}

export interface PaymentConfig {
  stripePublishableKey?: string;
  stripeSecretKey?: string;
  stripeSecretKeyConfigured?: boolean;
  stripeWebhookSecret?: string;
  stripeWebhookSecretConfigured?: boolean;
}

export interface TelegramConfig {
  botToken?: string;
  botTokenConfigured?: boolean;
  chatId?: string;
}

export interface GoogleAuthConfig {
  clientId?: string;
  googleClientSecret?: string;
  googleClientSecretConfigured?: boolean;
}

export interface LanguageConfig {
  enabledLanguages?: string[];
  defaultLanguage?: string;
  // Buyer-defined languages extending the bundled en/bn/ar locales.
  customLanguages?: CustomLanguageConfig[] | null;
}

// Buyer-defined currency beyond the bundled ISO presets (see
// lib/currency-presets.ts for the shared validation rules).
export interface CustomCurrency {
  code: string;
  symbol: string;
}

export interface StoreSettings {
  storeName: string;
  storeLogoUrl?: string;
  storeLogoDarkUrl?: string;
  pwaIconUrl?: string;
  headerNavConfig?: string;
  supportEmail: string;
  contactPhone: string;
  whatsappNumber?: string;
  storeAddress: string;
  currencySymbol: string;
  facebookUrl: string;
  instagramUrl: string;
  twitterUrl: string;
  monogramFee?: number;
  mtmPercent?: number;
  bankName?: string;
  bankAccName?: string;
  bankAccNumber?: string;
  bankRoutingSwift?: string;
  bankInstructions?: string;
  craftsmanshipVideoSrc?: string;
  craftsmanshipPosterSrc?: string;
  craftsmanshipTitle?: string;
  craftsmanshipSubtitle?: string;
  craftsmanshipCtaText?: string;
  craftsmanshipCtaLink?: string;
  footerBrandDesc?: string;
  footerNavConfig?: string;
  footerCopyrightText?: string;
  cartProgressBarConfig?: string;
  statsConfig?: string;
  trustBadgesConfig?: string; 
  productBadgesConfig?: string;
  newsletterTitle?: string; 
  newsletterSubtitle?: string;  
  newsletterDesc?: string; 
  newsletterCtaText?: string; 
  newsletterCouponCode?: string; 
  categoryCustomConfig?: string;
  socialLinksConfig?: string;
  paymentBadgesConfig?: string;
  aboutPageConfig?: string;
  faqPageConfig?: string;
  contactPageConfig?: string;
  privacyPageConfig?: string;
  termsPageConfig?: string;
  refundPageConfig?: string;
  uiStringOverrides?: string;

  // Dynamic gateway visibility and helper descriptor properties
  enableOnlinePayment?: boolean;
  onlinePaymentTitle?: string;
  onlinePaymentMethodsText?: string;
  enableMfs?: boolean;
  enableBankWire?: boolean;
  enableCod?: boolean;

  // Admin-managed BNPL bank-card EMI issuer list shown at checkout.
  bnplEmiBanks?: string[] | null;

  // Live Forex and target ISO currency configuration
  currencyCode?: string;
  autoConvertRates?: boolean;
  customCurrencies?: CustomCurrency[] | null;

  // Admin-managed integration configs. Secret fields are always masked
  // server-side before reaching the client.
  emailConfig?: EmailConfig | null;
  paymentConfig?: PaymentConfig | null;
  languageConfig?: LanguageConfig | null;
  telegramConfig?: TelegramConfig | null;
  googleAuthConfig?: GoogleAuthConfig | null;

  deliveryCutoffHour?: number;
  deliveryStartDays?: number;
  deliveryEndDays?: number;
  enableSocialToast?: boolean;
  socialToastMode?: "real" | "demo";
  socialToastInterval?: number;
  socialToastNames?: string;
  socialToastCities?: string;
  lookbookTitle?: string;
  lookbookSubtitle?: string;
  homepageLayout?: unknown;
  newCollectionTitle?: string;
  newCollectionSubtitle?: string;
}

export interface Product {
  id: number;
  sku?: string | null;
  image: string;
  category: string;
  title: string;
  price: number;
  oldPrice?: number | null;
  rating: number;
  reviewsCount: number;
  soldLast24h?: number | null;
  details?: string | null;
  richDetails?: RichDetailBlock[];
  care?: string | null;
  richCare?: RichCareBlock[];
  variants: Variant[];
  sizes?: string[] | null;
  bundleConfig?: BundleDiscountConfig;
  translations?: LocalizedTranslations;
  fbtConfig?: FbtConfig | string | null;
  isFlashSale?: boolean;
  isTrending?: boolean;
  isDealOfTheDay?: boolean;
  customTrustBadges?: TrustBadgeItem[] | string | null;
  badgeText?: string | null;

  attributes?: ProductAttribute[];
  skus?: ProductSKU[] | null;
  sizeChartTemplateId?: string | null;

  tabs?: { title: string; content: string }[];

  bnplConfig?: BnplConfig;
  arEnabled?: boolean;
  threeSixtyEnabled?: boolean;

  arGltfUrl?: string | null;
  arUsdzUrl?: string | null;
  privateServicesEnabled?: boolean;

  mixAndMatchConfig?: MixAndMatchConfig;

  giftWrapAllowed?: boolean;
  monogramAllowed?: boolean;
  monogramX?: number | null;
  monogramY?: number | null;
  monogramWidth?: number | null;
  monogramRotation?: number | null;
  mtmAllowed?: boolean;
  threeSixtyFrames?: string[] | null;
  passportConfig?: PassportConfig | string;
  sourcingConfig?: SourcingStage[] | string | null;
  outletStock?: OutletStockItem[] | string | null;
}

export interface CartItem {
  cartItemId: string;
  id: number;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  color: string;
  size: string;
  quantity: number;
  promoType?: "bundle" | "lookbook" | "standard";
}

export interface BundleItemConfig {
  variantIndex: number;
  size: string;
}

// Serializable review / Q&A shapes shared by the PDP server entry and its
// client islands. Dates are flattened to ISO strings for RSC serialization.
export interface ProductReview {
  id: string;
  productId?: number;
  author: string;
  avatar?: string | null;
  rating: number;
  title: string;
  content: string;
  verified: boolean;
  helpfulCount: number;
  response?: string | null;
  date: string;
  createdAt?: string;
  images?: string[];
  videos?: string[];
}

export interface ProductAnswer {
  id: string;
  questionId?: string;
  author: string;
  avatar?: string | null;
  role?: "atelier" | "community" | string;
  content: string;
  helpfulCount: number;
  date: string;
  createdAt?: string;
}

export interface ProductQuestion {
  id: string;
  productId?: number;
  author: string;
  avatar?: string | null;
  content: string;
  helpfulCount: number;
  date: string;
  createdAt?: string;
  answers: ProductAnswer[];
}
