// types/admin.ts
/**
 * Administrative Data Contracts and Component Props
 * Defines interfaces for orders, products, patrons, and dashboard tabs.
 */

import type {
  Dispatch,
  SetStateAction,
  ChangeEvent,
  FormEvent} from "react";
import "react";

import type {
  Product,
  SizeChartTemplate,
  StoreOutlet,
  TrustBadgeItem,
  ShippingZone,
  StoreSettings} from "./ecommerce";
import "./ecommerce";

import type {
  PaymentTranslationDraft,
  PaymentTranslationField,
} from "@/components/admin/PaymentMethodTranslationsPanel";
import type {
  SizeChartTranslationDraft,
  SizeChartTranslationField,
} from "@/components/admin/SizeChartTranslationsPanel";

// ─────────────────────────────────────────────────────────────
// 1. CORE ADMIN DATA MODELS
// ─────────────────────────────────────────────────────────────

export interface LowStockItem {
  id?: string;
  name?: string;
  title?: string;
  image?: string;
  sku?: string;
  color?: string;
  stock?: number;
  quantity?: number;
  [key: string]: unknown;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel?: () => void;
}

export interface FormVariant {
  id?: string;
  color: string;
  image: string;
  images?: string[];
  zoomImage?: string;
  zoomMap?: Record<string, string>;
  zoomImages?: string[];
  price?: number | "";
  oldPrice?: number | null;
  stock?: number | "";
}

export interface AdminProduct {
  id: number;
  title: string;
  category: string;
  price: number;
  stock: number;
  salesCount: number;
  variantsCount: number;
  status: "In Stock" | "Low Stock" | "Archived";
}

export interface AdminOrder {
  id: string;
  patronName: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  postcode?: string;
  date: string;
  status: "Ordered" | "Processing" | "Shipped" | "Delivered" | "Cancelled" | "Refunded" | string;
  total: number;
  items: string;
  orderItems?: unknown;
  couponCode?: string | null;
  discountAmount?: number | null;
  shippingCost?: number | null;
  taxCost?: number | null;
}

export interface PatronWallet {
  id: string;
  name: string;
  email: string;
  balance: number;
  joinedDate: string;
  status: "Active" | "Suspended";
}

export interface AdminContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status?: string;
  date: string;
}

export interface AdminBlogPost {
  id: string;
  image: string;
  category: string;
  title: string;
  excerpt: string;
  status?: string;
  date?: string;
  content?: string;
  translations?: unknown;
}

export interface AdminCoupon {
  id: string;
  code: string;
  discountType: "percentage" | "flat";
  value: number;
  minSubtotal: number;
}

export interface AdminShippingZone {
  id: string;
  regionName: string;
  taxRate: number;
  shippingCharge: number;
  deliveryDaysMin?: number;
  deliveryDaysMax?: number;
}

export interface AdminGatewayBlock {
  type: "title" | "paragraph" | "bullet" | "warning" | "image";
  content: string;
  bullets?: string[];
}

export interface AdminCustomGateway {
  id: string;
  name: string;
  accountInfo: string;
  instructions: string;
  enabled: boolean;
  translations?: Record<string, unknown> | string | null;
}

export interface AdminHeroSlide {
  id: string;
  type: "image" | "video";
  mediaUrl: string;
  subtitle: string;
  title: string;
  ctaText: string;
  ctaLink: string;
  order?: number;
}

export interface AdminUgcPost {
  id: string;
  image: string;
  username: string;
  likes: number;
  productId: number;
  instagramUrl?: string | null;
  date?: string;
}

export interface AdminLookbook {
  id: string;
  title: string;
  description: string;
  image: string;
  category: string;
  designerNote?: string;
  productIds: number[];
  date?: string;
  translations?: unknown;
}

export interface AdminTestimonial {
  id: string;
  name: string;
  title?: string;
  avatar?: string;
  quote: string;
  rating: number;
  image?: string;
  video?: string;
  verified: boolean;
  date?: string;
}

export interface AdminFaq {
  id: string;
  question: string;
  answer: string;
  order?: number;
  translations?: unknown;
}

export interface PressLogo {
  id: string;
  name: string;
  logoUrl?: string | null;
  linkUrl?: string | null;
  order?: number;
}

export interface AdminPressLogo {
  id: string;
  name: string;
  logoUrl?: string | null;
  linkUrl?: string | null;
  order?: number;
}

export interface AdminQuestionAnswer {
  id: string;
  questionId?: string;
  author: string;
  avatar?: string;
  role: "atelier" | "community" | string;
  content: string;
  status?: string;
  helpfulCount: number;
  date?: string;
}

export interface AdminQuestion {
  id: string;
  productId: number;
  author: string;
  avatar?: string;
  content: string;
  status?: string;
  helpfulCount: number;
  date?: string;
  answers: AdminQuestionAnswer[];
}

export interface AdminReview {
  id: string;
  productId: number;
  author: string;
  avatar?: string;
  rating: number;
  title: string;
  content: string;
  verified: boolean;
  status?: string;
  helpfulCount: number;
  images?: string[];
  videos?: string[];
  response?: string;
  date?: string;
}

// Per-locale counter label. Plain strings stay valid for stores that only
// need one language; object form adds optional translations per locale.
export interface StatLocalizedLabel {
  en?: string;
  bn?: string;
  ar?: string;
  // Buyer-defined custom languages resolve through the same shape.
  [key: string]: string | undefined;
}

export interface AdminStatItem {
  id: string;
  value: number | string;
  baseValue?: number;
  realCount?: number;
  totalDisplayValue?: number;
  // When true, the counter adds the real registered-user count on top of the
  // configured base value (legacy stores: the `stat-1` id behaves the same).
  hybrid?: boolean;
  label: string | StatLocalizedLabel;
  prefix?: string;
  suffix?: string;
}

export interface AdminHomeSection {
  id: string;
  label: string;
  enabled: boolean;
}

export interface AdminFooterLink {
  label: string;
  href: string;
  openInNewTab?: boolean;
}

export interface AdminFooterColumn {
  title: string;
  links: AdminFooterLink[];
}

export type ToastType = "success" | "error" | "info";

// ─────────────────────────────────────────────────────────────
// 2. ADMIN TAB & MODAL COMPONENT PROPS CONTRACTS
// ─────────────────────────────────────────────────────────────

export interface OverviewTabProps {
  activeOrders: number;
  handleEditClick: (product: Product) => void;
  handleImportDemoContent: () => void;
  isImporting: boolean;
  lowStockItems: LowStockItem[];
  patrons: PatronWallet[];
  products: Product[];
  orders?: AdminOrder[];
  setSelectedOrderDetails?: (order: AdminOrder | null) => void;
}

export interface ProductsTabProps {
  filteredProducts: Product[];
  handleEditClick: (product: Product) => void;
  productSearchQuery: string;
  resetForm: () => void;
  setIsAddModalOpen: (open: boolean) => void;
  setMtmAllowed: (allowed: boolean) => void;
  setProductSearchQuery: (query: string) => void;
  showToast: (msg: string, type?: ToastType) => void;
  deleteProduct: (id: number) => void;
  updateProductPrice: (id: number, adjustment: number) => void;
}

export interface OrdersTabProps {
  deleteOrder: (orderId: string) => void;
  getStatusColor: (status: AdminOrder["status"]) => string;
  orders: AdminOrder[];
  progressOrderStatus: (orderId: string) => void;
  setSelectedOrderDetails: (order: AdminOrder | null) => void;
  setOrders?: Dispatch<SetStateAction<AdminOrder[]>>;
}

export interface OrderInvoiceModalProps {
  selectedOrderDetails: AdminOrder;
  setSelectedOrderDetails: Dispatch<SetStateAction<AdminOrder | null>> | ((order: AdminOrder | null) => void);
  products: Product[];
  shippingZones: (AdminShippingZone | ShippingZone)[];
  storeSettings: StoreSettings;
  setOrders: Dispatch<SetStateAction<AdminOrder[]>>;
  showToast: (msg: string, type?: ToastType) => void;
}

export interface WalletsTabProps {
  deletePatron: (patronId: string, name: string) => void;
  filteredPatrons: PatronWallet[];
  handleCustomWalletAdjust: (patron: PatronWallet) => void;
  patronSearchQuery: string;
  patrons: PatronWallet[];
  setPatronSearchQuery: (query: string) => void;
  setSelectedPatron: (patron: PatronWallet | null) => void;
  togglePatronStatus: (patronId: string, currentStatus: "Active" | "Suspended") => void;
}

export interface PatronDetailModalProps {
  selectedPatron: PatronWallet | null;
  setSelectedPatron: (patron: PatronWallet | null) => void;
}

export interface SizeChartsTabProps {
  chartNameInput?: string;
  setChartNameInput?: (name: string) => void;
  chartGuideImageInput: string;
  setChartGuideImageInput: (value: string) => void;
  chartInstructionsInput?: string;
  setChartInstructionsInput?: (inst: string) => void;
  chartHeadersInput: string;
  setChartHeadersInput: (value: string) => void;
  chartRowsInput: Record<string, string>[];
  setChartRowsInput: Dispatch<SetStateAction<Record<string, string>[]>>;
  editingChart: SizeChartTemplate | null;
  handleAddChartRow: (headers: string[]) => void;
  handleChartGuideImageUpload: (e: ChangeEvent<HTMLInputElement>) => void;
  handleCreateSizeChart: (e: FormEvent) => void | Promise<void>;
  handleEditChartClick: (chart: SizeChartTemplate) => void;
  deleteChart: (chart: SizeChartTemplate) => void;
  isUploadingChartImg: boolean;
  resetChartForm: () => void;
  sizeCharts: SizeChartTemplate[];
  translationsChart: SizeChartTemplate | null;
  translationsActiveLang: string;
  sizeChartTranslationDrafts: Record<string, SizeChartTranslationDraft>;
  sizeChartTranslationsEdited: Record<string, boolean>;
  isSavingTranslations: boolean;
  openTranslationsFor: (chart: SizeChartTemplate) => void;
  closeTranslations: () => void;
  setTranslationsActiveLang: (code: string) => void;
  updateSizeChartTranslationField: (lang: string, field: SizeChartTranslationField, value: string) => void;
  saveSizeChartTranslations: () => void | Promise<void>;
}

export interface ShippingTabProps {
  editingZone: AdminShippingZone | null;
  handleCreateZone: (e: FormEvent, extraData?: { deliveryDaysMin: number; deliveryDaysMax: number }) => void | Promise<void>;
  handleEditZoneClick: (zone: AdminShippingZone) => void;
  newZoneName: string;
  newZoneShipping: number | "";
  newZoneTax: number | "";
  setEditingZone: (zone: AdminShippingZone | null) => void;
  setNewZoneName: (name: string) => void;
  setNewZoneShipping: (val: number | "") => void;
  setNewZoneTax: (val: number | "") => void;
  shippingZones: (AdminShippingZone | ShippingZone)[];
  deleteZone: (zone: AdminShippingZone) => void;
}

export interface CouponsTabProps {
  editingCoupon: AdminCoupon | null;
  handleCreateCoupon: (e: FormEvent) => void | Promise<void>;
  handleEditCouponClick: (coupon: AdminCoupon) => void;
  handleDeleteCoupon: (coupon: AdminCoupon) => void;
  newCouponCode: string;
  newCouponValue: number | "";
  newDiscountType: "percentage" | "flat";
  newMinSubtotal: number | "";
  setEditingCoupon: (coupon: AdminCoupon | null) => void;
  setNewCouponCode: (code: string) => void;
  setNewCouponValue: (val: number | "") => void;
  setNewDiscountType: (type: "percentage" | "flat") => void;
  setNewMinSubtotal: (val: number | "") => void;
  coupons: AdminCoupon[];
}

export interface InquiriesTabProps {
  handleDeleteInquiry: (id: string) => void;
  inquiries: AdminContactMessage[];
  isLoadingInquiries: boolean;
  patrons: PatronWallet[];
  setSelectedInquiry: (inquiry: AdminContactMessage | null) => void;
  markInquiryStatus?: (id: string, status: string) => void;
}

export interface InquiryDetailModalProps {
  selectedInquiry: AdminContactMessage | null;
  setSelectedInquiry: (inquiry: AdminContactMessage | null) => void;
  markInquiryStatus?: (id: string, status: string) => void;
}

export interface QATabProps {
  adminQuestions: AdminQuestion[];
  answeringQuestion: AdminQuestion | null;
  atelierAnswerText: string;
  fetchAdminQuestions: () => void;
  inquiries?: AdminContactMessage[];
  isLoadingQA: boolean;
  qaSearchQuery: string;
  setAdminQuestions: Dispatch<SetStateAction<AdminQuestion[]>>;
  setAnsweringQuestion: (q: AdminQuestion | null) => void;
  setAtelierAnswerText: (text: string) => void;
  setQaSearchQuery: (query: string) => void;
  showConfirm: (opts: ConfirmOptions) => void;
  showToast: (msg: string, type?: ToastType) => void;
  products: Product[];
}

export interface ReviewsTabProps {
  adminReplyText: string;
  adminReviews: AdminReview[];
  editingReviewItem: AdminReview | null;
  handleRevAvatarUpload: (e: ChangeEvent<HTMLInputElement>) => void;
  isLoadingReviews: boolean;
  isUploadingRevAvatar: boolean;
  replyingReview: AdminReview | null;
  revAuthor: string;
  revAvatar: string;
  revContent: string;
  revDate: string;
  revHelpfulCount: number;
  revImagesText: string;
  revProductId: number | "";
  revRating: number;
  revResponse: string;
  revTitle: string;
  revVerified: boolean;
  revVideosText: string;
  reviewModalOpen: boolean;
  reviewSearchQuery: string;
  setAdminReplyText: (text: string) => void;
  setAdminReviews: Dispatch<SetStateAction<AdminReview[]>>;
  setEditingReviewItem: (rev: AdminReview | null) => void;
  setReplyingReview: (rev: AdminReview | null) => void;
  setRevAuthor: (val: string) => void;
  setRevAvatar: (val: string) => void;
  setRevContent: (val: string) => void;
  setRevDate: (val: string) => void;
  setRevHelpfulCount: (val: number) => void;
  setRevImagesText: (val: string) => void;
  setRevProductId: (val: number | "") => void;
  setRevRating: (val: number) => void;
  setRevResponse: (val: string) => void;
  setRevTitle: (val: string) => void;
  setRevVerified: (val: boolean) => void;
  setRevVideosText: (val: string) => void;
  setReviewModalOpen: (open: boolean) => void;
  setReviewSearchQuery: (query: string) => void;
  showConfirm: (opts: ConfirmOptions) => void;
  showToast: (msg: string, type?: ToastType) => void;
  products: Product[];
}

export interface BlogTabProps {
  blogPosts: AdminBlogPost[];
  handleDeleteBlogPost: (id: string) => void;
  handleEditBlogPost: (post: AdminBlogPost) => void;
  isLoadingBlog: boolean;
  resetBlogForm: () => void;
  setIsBlogModalOpen: Dispatch<SetStateAction<boolean>>;
}

export interface BlogEditorModalProps {
  blogBlocks: {
    type: "title" | "paragraph" | "bullet" | "quote" | "image";
    content: string;
    bullets?: string[];
  }[];
  blogCategory: string;
  blogContent: string;
  blogExcerpt: string;
  blogImage: string;
  blogTitle: string;
  handleBlogImageUpload: (e: ChangeEvent<HTMLInputElement>) => void;
  handleCreateBlogPost: (e: FormEvent) => void;
  isUploadingBlogImg: boolean;
  setBlogBlocks: Dispatch<SetStateAction<{
    type: "title" | "paragraph" | "bullet" | "quote" | "image";
    content: string;
    bullets?: string[];
  }[]>>;
  setBlogCategory: (val: string) => void;
  setBlogContent: (val: string) => void;
  setBlogExcerpt: (val: string) => void;
  setBlogImage: (val: string) => void;
  setBlogTitle: (val: string) => void;
  setIsBlogModalOpen: Dispatch<SetStateAction<boolean>>;
}

export interface OutletsTabProps {
  editingOutlet: StoreOutlet | null;
  isLoadingOutlets: boolean;
  outletAddress: string;
  outletCity: string;
  outletLat: number | "";
  outletLng: number | "";
  outletName: string;
  outletPhone: string;
  outletsList: StoreOutlet[];
  setEditingOutlet: (outlet: StoreOutlet | null) => void;
  setOutletAddress: (val: string) => void;
  setOutletCity: (val: string) => void;
  setOutletLat: (val: number | "") => void;
  setOutletLng: (val: number | "") => void;
  setOutletName: (val: string) => void;
  setOutletPhone: (val: string) => void;
  setOutletsList: Dispatch<SetStateAction<StoreOutlet[]>>;
  showToast: (msg: string, type?: ToastType) => void;
}

export interface SettingsTabProps {
  bankAccName?: string;
  bankAccNumber?: string;
  bankInstructions?: string;
  bankName?: string;
  bankRoutingSwift?: string;
  cashbackPercent?: number;
  contactPhone?: string;
  whatsappNumber?: string;
  currencySymbol?: string;
  facebookUrl?: string;
  handleLogoUpload?: (e: ChangeEvent<HTMLInputElement>) => void;
  handleDarkLogoUpload?: (e: ChangeEvent<HTMLInputElement>) => void;
  handleSaveStoreSettings?: (e: FormEvent) => void;
  instagramUrl?: string;
  isSavingSettings?: boolean;
  isUploadingLogo?: boolean;
  isUploadingDarkLogo?: boolean;
  pbGiftProductId?: string;
  pbTier1?: number;
  pbTier2?: number;
  pbTier2Discount?: number;
  pbTier3?: number;
  setBankAccName?: (val: string) => void;
  setBankAccNumber?: (val: string) => void;
  setBankInstructions?: (val: string) => void;
  setBankName?: (val: string) => void;
  setBankRoutingSwift?: (val: string) => void;
  setCashbackPercent?: (val: number) => void;
  setContactPhone?: (val: string) => void;
  setWhatsappNumber?: (val: string) => void;
  setCurrencySymbol?: (val: string) => void;
  setFacebookUrl?: (val: string) => void;
  setInstagramUrl?: (val: string) => void;
  setPbGiftProductId?: (val: string) => void;
  setPbTier1?: (val: number) => void;
  setPbTier2?: (val: number) => void;
  setPbTier2Discount?: (val: number) => void;
  setPbTier3?: (val: number) => void;
  setShowWalletBanners?: (val: boolean) => void;
  setStoreAddress?: (val: string) => void;
  setStoreLogoUrl?: (val: string) => void;
  setStoreLogoDarkUrl?: (val: string) => void;
  setStoreName?: (val: string) => void;
  setSupportEmail?: (val: string) => void;
  setTwitterUrl?: (val: string) => void;
  setWalletEnabled?: (val: boolean) => void;
  setWelcomeBonusAmount?: (val: number) => void;
  showWalletBanners?: boolean;
  storeAddress?: string;
  storeLogoUrl?: string;
  storeLogoDarkUrl?: string;
  storeName?: string;
  supportEmail?: string;
  twitterUrl?: string;
  walletEnabled?: boolean;
  welcomeBonusAmount?: number;
  products?: Product[];
}

export interface GatewaysTabProps {
  customGateways: AdminCustomGateway[];
  deleteGateway: (gw: AdminCustomGateway) => void;
  editingGateway: AdminCustomGateway | null;
  gwBlocks: AdminGatewayBlock[];
  handleCreateGateway: (e: FormEvent) => void;
  handleEditGatewayClick: (gw: AdminCustomGateway) => void;
  handleGwDetailImageUpload: (bIdx: number, e: ChangeEvent<HTMLInputElement>) => void;
  isSavingTranslations: boolean;
  newGwAccount: string;
  newGwName: string;
  openTranslationsFor: (gw: AdminCustomGateway) => void;
  paymentTranslationDrafts: Record<string, PaymentTranslationDraft>;
  paymentTranslationsEdited: Record<string, boolean>;
  resetGatewayForm: () => void;
  saveGatewayTranslations: () => void;
  setGwBlocks: Dispatch<SetStateAction<AdminGatewayBlock[]>>;
  setNewGwAccount: (val: string) => void;
  setNewGwName: (val: string) => void;
  setTranslationsActiveLang: (lang: string) => void;
  toggleGatewayStatus: (gw: AdminCustomGateway) => void;
  translationsActiveLang: string;
  translationsGateway: AdminCustomGateway | null;
  updatePaymentTranslationField: (lang: string, field: PaymentTranslationField, value: string) => void;
}

export interface StatsConfigTabProps {
  adminStats: AdminStatItem[];
  handleSaveStats: () => void;
  isSavingStats: boolean;
  isStatsDirty?: boolean;
  setAdminStats: Dispatch<SetStateAction<AdminStatItem[]>>;
}

export type NavConfigTabProps = Record<string, never>;

export interface NewsletterConfigTabProps {
  handleSaveStoreSettings: (e: FormEvent) => void;
  isSavingSettings: boolean;
  newsletterCouponCode: string;
  newsletterCtaText: string;
  newsletterDesc: string;
  newsletterSubtitle: string;
  newsletterTitle: string;
  setNewsletterCouponCode: (val: string) => void;
  setNewsletterCtaText: (val: string) => void;
  setNewsletterDesc: (val: string) => void;
  setNewsletterSubtitle: (val: string) => void;
  setNewsletterTitle: (val: string) => void;
  coupons: AdminCoupon[];
}

export interface CraftsmanshipTabProps {
  craftsmanshipCtaLink: string;
  craftsmanshipCtaText: string;
  craftsmanshipPosterSrc: string;
  craftsmanshipSubtitle: string;
  craftsmanshipTitle: string;
  craftsmanshipVideoSrc: string;
  handleSaveStoreSettings?: (e: FormEvent) => void;
  isCraftsmanshipDirty?: boolean;
  isSavingSettings?: boolean;
  setCraftsmanshipCtaLink: (val: string) => void;
  setCraftsmanshipCtaText: (val: string) => void;
  setCraftsmanshipPosterSrc: (val: string) => void;
  setCraftsmanshipSubtitle: (val: string) => void;
  setCraftsmanshipTitle: (val: string) => void;
  setCraftsmanshipVideoSrc: (val: string) => void;
}

export interface LayoutBuilderTabProps {
  homeSections: AdminHomeSection[];
  isLayoutDirty: boolean;
  isSavingLayout: boolean;
  moveSection: (index: number, direction: "up" | "down") => void;
  saveHomepageLayout: () => void;
  toggleSectionVisibility: (id: string) => void;
  setHomeSections?: Dispatch<SetStateAction<AdminHomeSection[]>>;
}

export interface TrustBadgesTabProps {
  adminTrustBadges: TrustBadgeItem[];
  handleSaveTrustBadges: (e: FormEvent) => void;
  isSavingSettings: boolean;
  setAdminTrustBadges: Dispatch<SetStateAction<TrustBadgeItem[]>>;
}

export interface FooterConfigTabProps {
  footerBrandDesc: string;
  footerCopyrightText: string;
  footerNavColumns: AdminFooterColumn[];
  handleSaveFooterConfig: (e: FormEvent) => void;
  isSavingSettings: boolean;
  setFooterBrandDesc: (val: string) => void;
  setFooterCopyrightText: (val: string) => void;
  setFooterNavColumns: (columns: AdminFooterColumn[]) => void;
}

export interface FaqTabProps {
  faqList: AdminFaq[];
  handleCreateFaq: (e: FormEvent) => void;
  handleDeleteFaq: (id: string) => void;
  isLoadingFaq: boolean;
  newFaqAnswer: string;
  newFaqQuestion: string;
  setNewFaqAnswer: (val: string) => void;
  setNewFaqQuestion: (val: string) => void;
}

export interface PressLogosTabProps {
  editingPress?: AdminPressLogo | null;
  handleCreatePressLogo: (e: FormEvent) => void;
  handleDeletePressLogo: (id: string) => void;
  handleEditPressLogoClick?: (item: AdminPressLogo) => void;
  handleMovePressLogo?: (index: number, direction: "up" | "down") => void;
  handlePressImageUpload: (e: ChangeEvent<HTMLInputElement>) => void;
  isLoadingPress: boolean;
  isUploadingPressImg: boolean;
  newPressLinkUrl: string;
  newPressLogoUrl: string;
  newPressName: string;
  pressLogos: AdminPressLogo[];
  resetPressForm?: () => void;
  setNewPressLinkUrl: (val: string) => void;
  setNewPressLogoUrl: (val: string) => void;
  setNewPressName: (val: string) => void;
}

export interface HeroSliderTabProps {
  editingSlide?: AdminHeroSlide | null;
  handleCreateHeroSlide: (e: FormEvent) => void;
  handleDeleteHeroSlide: (id: string) => void;
  handleEditHeroSlideClick?: (slide: AdminHeroSlide) => void;
  handleMoveHeroSlide?: (index: number, direction: "up" | "down") => void;
  handleMediaUpload: (e: ChangeEvent<HTMLInputElement>) => void;
  heroSlides: AdminHeroSlide[];
  isLoadingHero: boolean;
  isUploadingMedia: boolean;
  newSlideCtaLink: string;
  newSlideCtaText: string;
  newSlideMediaUrl: string;
  newSlideSubtitle: string;
  newSlideTitle: string;
  newSlideType: "image" | "video";
  resetHeroSlideForm?: () => void;
  setNewSlideCtaLink: (val: string) => void;
  setNewSlideCtaText: (val: string) => void;
  setNewSlideMediaUrl: (val: string) => void;
  setNewSlideSubtitle: (val: string) => void;
  setNewSlideTitle: (val: string) => void;
  setNewSlideType: (val: "image" | "video") => void;
}

export interface UgcTabProps {
  handleCreateUgcPost: (e: FormEvent) => void;
  handleDeleteUgcPost: (id: string) => void;
  handleEditUgcPost: (post: AdminUgcPost) => void;
  handleUgcImageUpload: (e: ChangeEvent<HTMLInputElement>) => void;
  isLoadingUgc: boolean;
  isUploadingUgcImg: boolean;
  editingUgcPost: AdminUgcPost | null;
  resetUgcForm: () => void;
  newUgcImage: string;
  newUgcInstagramUrl: string;
  newUgcLikes: number | "";
  newUgcProductId: number | "";
  newUgcUsername: string;
  setNewUgcImage: (val: string) => void;
  setNewUgcInstagramUrl: (val: string) => void;
  setNewUgcLikes: (val: number | "") => void;
  setNewUgcProductId: (val: number | "") => void;
  setNewUgcUsername: (val: string) => void;
  ugcPosts: AdminUgcPost[];
  products: Product[];
}

export interface LookbookTabProps {
  handleCreateLookbook: (e: FormEvent) => void;
  handleDeleteLookbook: (id: string) => void;
  handleLookbookImageUpload: (e: ChangeEvent<HTMLInputElement>) => void;
  isLoadingLookbook: boolean;
  isUploadingLookImg: boolean;
  lookbookList: AdminLookbook[];
  newLookCategory: string;
  newLookDescription: string;
  newLookDesignerNote: string;
  newLookImage: string;
  newLookTitle: string;
  selectedLookProductIds: number[];
  setNewLookCategory: (val: string) => void;
  setNewLookDescription: (val: string) => void;
  setNewLookDesignerNote: (val: string) => void;
  setNewLookImage: (val: string) => void;
  setNewLookTitle: (val: string) => void;
  toggleProductSelection: (id: number) => void;
  products: Product[];
}

export interface TestimonialsTabProps {
  adminTestimonials: AdminTestimonial[];
  setAdminTestimonials: (updater: (prev: AdminTestimonial[]) => AdminTestimonial[]) => void;
  handleCreateTestimonial: (e: FormEvent) => void;
  handleDeleteTestimonial: (id: string) => void;
  isLoadingTestimonials: boolean;
  newTestAvatar: string;
  newTestImage: string;
  newTestName: string;
  newTestQuote: string;
  newTestRating: number;
  newTestTitle: string;
  newTestVideo: string;
  setNewTestAvatar: (val: string) => void;
  setNewTestImage: (val: string) => void;
  setNewTestName: (val: string) => void;
  setNewTestQuote: (val: string) => void;
  setNewTestRating: (val: number) => void;
  setNewTestTitle: (val: string) => void;
  setNewTestVideo: (val: string) => void;
}

// ─────────────────────────────────────────────────────────────
// 3. ⚡ CLEAN & ATOMIC PRODUCT FORM MODAL PROPS CONTRACT
// ─────────────────────────────────────────────────────────────
export interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveSuccess: () => void;
  existingCategories: string[];
  sizeCharts: SizeChartTemplate[];
  outletsList: StoreOutlet[];
  products: Product[];
}
