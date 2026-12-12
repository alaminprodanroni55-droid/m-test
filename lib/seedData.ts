// lib/seedData.ts
//
// Shared seed constants for the public read endpoints and the aggregated
// bootstrap route. Both must surface identical default content on an empty
// database, so the data lives here instead of being duplicated per route.

import type { Prisma } from "@prisma/client";

// Default coupon set seeded when the coupon table is empty.
export const DEFAULT_COUPONS: Prisma.CouponCreateManyInput[] = [
  { code: "WELCOME10", discountType: "percentage", value: 10, minSubtotal: 0 },
  { code: "BLACKFRIDAY20", discountType: "percentage", value: 20, minSubtotal: 100 },
];

// Default size chart presets (apparel + footwear) seeded when the
// size chart table is empty.
export const PRESET_SIZE_CHARTS: Prisma.SizeChartTemplateCreateManyInput[] = [
  {
    id: "preset-fashion",
    name: "Standard Apparel Sizing Chart",
    headers: ["Size", "Chest", "Waist", "Length"] as unknown as Prisma.InputJsonValue,
    rows: [
      { Size: "S", Chest: "34 - 36 in", Waist: "28 - 30 in", Length: "26.5 in" },
      { Size: "M", Chest: "38 - 40 in", Waist: "32 - 34 in", Length: "27.5 in" },
      { Size: "L", Chest: "42 - 44 in", Waist: "36 - 38 in", Length: "28.5 in" },
      { Size: "XL", Chest: "46 - 48 in", Waist: "40 - 42 in", Length: "29.5 in" }
    ] as unknown as Prisma.InputJsonValue,
    guideImage: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=500&q=80"
  },
  {
    id: "preset-sneakers",
    name: "Standard Footwear Sizing Chart",
    headers: ["Size", "US Sizing", "UK Sizing", "EU Sizing"] as unknown as Prisma.InputJsonValue,
    rows: [
      { Size: "S", "US Sizing": "7 - 8", "UK Sizing": "6 - 7", "EU Sizing": "40 - 41" },
      { Size: "M", "US Sizing": "8.5 - 9.5", "UK Sizing": "7.5 - 8.5", "EU Sizing": "42 - 43" },
      { Size: "L", "US Sizing": "10 - 11", "UK Sizing": "9 - 10", "EU Sizing": "44 - 45" },
      { Size: "XL", "US Sizing": "11.5 - 12.5", "UK Sizing": "10.5 - 11.5", "EU Sizing": "46 - 47" }
    ] as unknown as Prisma.InputJsonValue,
    guideImage: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=500&q=80"
  }
];

// Default store settings row created on first public read so the frontend
// always has a valid configuration.
export const DEFAULT_PUBLIC_SETTINGS: Prisma.StoreSettingCreateInput = {
  id: "store-config-default",
  storeName: "Maison",
  supportEmail: "hello@maison.com",
  contactPhone: "+1 (555) 019-2834",
  storeAddress: "123 Luxury Ave, New York, NY 10001",
  currencySymbol: "$",
  facebookUrl: "https://facebook.com",
  instagramUrl: "https://instagram.com",
  twitterUrl: "https://twitter.com",
  enableSocialToast: true,
  socialToastMode: "real",
  socialToastInterval: 15,
  socialToastNames: "Rahat, Tanvir, Sofia, James, Sarah, Amina",
  socialToastCities: "Dhaka, Chittagong, New York, London, Sylhet",
};
