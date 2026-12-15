// lib/validations.ts
// Provides Zod validation schemas for request input validation across
// the application. Includes schemas for order creation, contact forms,
// coupon management, product creation/update, and blog posts.

import { z } from "zod";
import { fieldLengthLimit } from "@/lib/i18n-content";

// Schema for order creation requests.
export const OrderSchema = z.object({
  patronName: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(6, "Phone number is too short"),
  address: z.string().min(5, "Address must be at least 5 characters"),
  city: z.string().min(2, "City is required"),
  postcode: z.string().min(2, "Postcode is required"),
  total: z.number().min(0, "Total amount cannot be negative"),
  items: z.string().min(1, "Items description is required"),
});

// Schema for customer contact form submissions.
export const ContactSchema = z.object({
  name: z.string().min(2, "Name is required").max(120),
  email: z.string().email("Invalid email address").max(200),
  subject: z.string().min(3, "Subject is required").max(200),
  message: z.string().min(10, "Message must be at least 10 characters").max(4000),
});

// Schema for creating a discount coupon.
export const CouponSchema = z
  .object({
    code: z.string().min(3, "Coupon code is required").toUpperCase(),
    discountType: z.enum(["percentage", "flat"]),
    value: z.number().positive("Discount value must be positive"),
    minSubtotal: z.number().nonnegative("Minimum subtotal must be non-negative"),
  })
  .refine((data) => data.discountType !== "percentage" || data.value <= 100, {
    message: "Percentage discount cannot exceed 100%",
    path: ["value"],
  });

// Schema for product creation with safe numeric coercion for string-based inputs.
// Heritage GPS sourcing map. Stage fields stay optional so historical rows
// keep validating, but GPS numbers are range-enforced everywhere; looseObject
// preserves any extra keys already stored in older rows.
const SourcingStageSchema = z.looseObject({
  phase: z.string().optional(),
  location: z.string().optional(),
  coordinates: z.string().optional(),
  artisan: z.string().optional(),
  carbonOffset: z.string().optional(),
  details: z.string().optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  mapX: z.number().optional(),
  mapY: z.number().optional(),
});

const SourcingConfigSchema = z.union([
  z.looseObject({ enabled: z.boolean().optional(), stages: z.array(SourcingStageSchema).optional() }),
  z.array(SourcingStageSchema),
  z.string(),
]);

// Variant rows: fields stay optional so historical rows keep validating, but
// price/stock numbers are range-enforced; looseObject preserves extra keys.
const ProductVariantSchema = z.looseObject({
  color: z.string().max(100).optional(),
  image: z.string().optional(),
  price: z.coerce.number().nonnegative().optional(),
  oldPrice: z.coerce.number().nonnegative().optional(),
  stock: z.coerce.number().int().nonnegative().optional(),
});

// SKU combo matrix rows: optional fields keep historical rows valid, but
// price/stock numbers are range-enforced; looseObject preserves extra keys.
const ProductSkuSchema = z.looseObject({
  skuCode: z.string().max(100).optional(),
  color: z.string().optional(),
  specs: z.record(z.string(), z.string()).optional(),
  price: z.coerce.number().positive().optional(),
  oldPrice: z.coerce.number().nonnegative().optional(),
  stock: z.coerce.number().int().nonnegative().optional(),
});

// Tab rows: looseObject preserves legacy extra keys; text is capped so an
// accidental paste cannot push megabytes into the JSON column.
const ProductTabSchema = z.looseObject({
  title: z.string().max(200).optional(),
  content: z.string().max(fieldLengthLimit("content")).optional(),
});

export const ProductSchema = z.object({
  title: z.string().min(2, "Product title must be at least 2 characters").max(fieldLengthLimit("title")),
  category: z.string().min(2, "Category is required").max(200),
  price: z.coerce.number().positive("Price must be a positive number"),
  oldPrice: z.coerce.number().nonnegative().optional().nullable(),
  sku: z.string().optional().nullable(),
  image: z.string().min(1, "Image URL is required"),
  soldLast24h: z.coerce.number().nonnegative().optional().nullable(),
  details: z.string().max(fieldLengthLimit("details")).optional().nullable(),
  care: z.string().max(fieldLengthLimit("details")).optional().nullable(),
  isFlashSale: z.boolean().optional().default(false),
  isTrending: z.boolean().optional().default(false),
  isDealOfTheDay: z.boolean().optional().default(false),
  privateServicesEnabled: z.boolean().optional().default(false),
  badgeText: z.string().max(fieldLengthLimit("badgeText")).optional().nullable(),
  giftWrapAllowed: z.boolean().optional().default(false),
  monogramAllowed: z.boolean().optional().default(false),
  monogramX: z.number().optional().nullable(),
  monogramY: z.number().optional().nullable(),
  monogramWidth: z.number().optional().nullable(),
  monogramRotation: z.number().optional().nullable(),
  mtmAllowed: z.boolean().optional().default(false),
  arEnabled: z.boolean().optional(),
  threeSixtyEnabled: z.boolean().optional().default(false),
  arGltfUrl: z.string().optional().nullable(),
  arUsdzUrl: z.string().optional().nullable(),
  sizeChartTemplateId: z.string().optional().nullable(),

  // Complex JSON fields that can be provided as arrays, objects, or JSON strings.
  variants: z.union([z.array(ProductVariantSchema), z.string()]).optional().default([]),
  sizes: z.union([z.array(z.string()), z.string()]).optional().nullable(),
  attributes: z.union([z.array(z.record(z.string(), z.unknown())), z.string()]).optional().nullable(),
  skus: z.union([z.array(ProductSkuSchema), z.string()]).optional().nullable(),
  richDetails: z.union([z.array(z.record(z.string(), z.unknown())), z.string()]).optional().nullable(),
  tabs: z.union([z.array(ProductTabSchema), z.string()]).optional().nullable(),
  bundleConfig: z.union([z.record(z.string(), z.unknown()), z.string()]).optional().nullable(),
  mixAndMatchConfig: z.union([z.record(z.string(), z.unknown()), z.string()]).optional().nullable(),
  bnplConfig: z.union([z.record(z.string(), z.unknown()), z.string()]).optional().nullable(),
  passportConfig: z.union([z.record(z.string(), z.unknown()), z.string()]).optional().nullable(),
  sourcingConfig: SourcingConfigSchema.optional().nullable(),
  outletStock: z.union([z.array(z.record(z.string(), z.unknown())), z.record(z.string(), z.unknown()), z.string()]).optional().nullable(),
  fbtConfig: z.union([z.array(z.record(z.string(), z.unknown())), z.record(z.string(), z.unknown()), z.string()]).optional().nullable(),
  customTrustBadges: z.union([z.array(z.record(z.string(), z.unknown())), z.string()]).optional().nullable(),
  threeSixtyFrames: z.union([z.array(z.string()), z.string()]).optional().nullable(),
});

// Schema for product updates (all fields optional except id).
export const ProductUpdateSchema = ProductSchema.partial().extend({
  id: z.coerce.number().positive("Product ID is required for updates"),
});

// Schema for blog post creation.
export const BlogPostSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "Article title is required"),
  category: z.string().min(1, "Category is required"),
  excerpt: z.string().min(1, "Excerpt is required"),
  image: z.string().min(1, "Cover image is required"),
  // Editorial workflow: drafts stay hidden from the storefront until published.
  status: z.enum(["Draft", "Published"]).optional(),
  // Same length cap the translations path enforces for `content`
  // (100,000 characters) so both write paths stay consistent.
  content: z.string().max(fieldLengthLimit("content")).optional().nullable(),
});

// Schema for blog post updates (all fields optional except id).
export const BlogPostUpdateSchema = BlogPostSchema.partial().extend({
  id: z.string().min(1, "Blog Post ID is required for updates"),
});

// Envelope for the Stripe checkout request. Prices are always recalculated
// server-side; this schema only gates the shape and length of cart inputs.
export const StripeCheckoutSchema = z.object({
  orderItems: z
    .array(
      z.object({
        id: z.coerce.number().int().nonnegative(),
        quantity: z.coerce.number().int().positive(),
        color: z.string().max(100).default("Default"),
        size: z.string().max(100).default("Standard"),
        customPrice: z.number().nonnegative().optional(),
        promoType: z.enum(["bundle", "lookbook", "standard"]).default("standard"),
        isFreeGift: z.boolean().default(false),
      })
    )
    .max(100)
    .default([]),
  email: z
    .union([z.string().max(200).email("Invalid email address."), z.literal(""), z.null()])
    .optional(),
  name: z.union([z.string().max(200), z.null()]).optional(),
  phone: z.union([z.string().max(50), z.null()]).optional(),
  address: z.union([z.string().max(500), z.null()]).optional(),
  city: z.union([z.string().max(120), z.null()]).optional(),
  postcode: z.union([z.string().max(40), z.null()]).optional(),
  currencySymbol: z.union([z.string().max(10), z.null()]).optional(),
  isEmi: z.boolean().optional(),
  emiBank: z.union([z.string().max(100), z.null()]).optional(),
  emiTenure: z.coerce.number().int().positive().optional(),
  monthlyAmount: z.union([z.string().max(20), z.number(), z.null()]).optional(),
  couponCode: z.union([z.string().max(60), z.null()]).optional(),
  regionId: z.union([z.string().max(100), z.null()]).optional(),
  walletCreditsUsed: z.coerce.number().nonnegative().optional(),
});
