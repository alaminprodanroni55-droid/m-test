// app/api/bootstrap/route.ts
// Aggregated read-only bootstrap payload for the storefront's client data
// layer. Collapses the five public GET endpoints (products, settings,
// shipping zones, coupons, size charts) into a single request, so a fresh
// page load costs one round trip instead of five — the dominant win on
// high-latency connections and serverless cold starts.
// Seeding and fallback semantics mirror each source endpoint exactly.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseProductsArray } from "@/lib/productSerializer";
import { PRODUCTS_DATA } from "@/lib/data";
import { DEMO_SHIPPING_ZONES } from "@/lib/demoData";
import { DEFAULT_COUPONS, PRESET_SIZE_CHARTS, DEFAULT_PUBLIC_SETTINGS } from "@/lib/seedData";
import type { Product, SizeChartTemplate, ShippingZone, StoreSettings } from "@/types/ecommerce";
import type { Coupon } from "@/context/ProductsContext";

export const dynamic = "force-dynamic";

const DEFAULT_ID = "store-config-default";

// Mirrors GET /api/products: full catalog ordered by id desc; a reachable but
// empty catalog yields [] (array-trust), an unreachable database yields the
// static demo catalog.
async function loadProducts(): Promise<Product[]> {
  try {
    const raw = await prisma.product.findMany({ orderBy: { id: "desc" } });
    return parseProductsArray(raw);
  } catch (_error) {
    return PRODUCTS_DATA;
  }
}

// Mirrors GET /api/settings: creates the default row on first read and strips
// the admin-managed integration credentials from the public payload.
async function loadSettings(): Promise<StoreSettings | null> {
  try {
    let settings = await prisma.storeSetting.findUnique({
      where: { id: DEFAULT_ID },
    });

    if (!settings) {
      settings = await prisma.storeSetting.create({ data: DEFAULT_PUBLIC_SETTINGS });
    }

    const { emailConfig: _emailConfig, paymentConfig: _paymentConfig, telegramConfig: _telegramConfig, ...publicSettings } =
      settings as unknown as StoreSettings & Record<string, unknown>;

    return publicSettings as StoreSettings;
  } catch (_error) {
    return null;
  }
}

// Mirrors GET /api/shipping-zones: demo zones on empty or unreachable database.
async function loadShippingZones(): Promise<ShippingZone[]> {
  try {
    const zones = await prisma.shippingZone.findMany({ orderBy: { createdAt: "asc" } });
    return zones.length > 0 ? (zones as unknown as ShippingZone[]) : (DEMO_SHIPPING_ZONES as unknown as ShippingZone[]);
  } catch (_error) {
    return DEMO_SHIPPING_ZONES as unknown as ShippingZone[];
  }
}

// Mirrors GET /api/coupons: seeds the default coupons when the table is empty.
async function loadCoupons(): Promise<Coupon[]> {
  try {
    let coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });

    if (coupons.length === 0) {
      await prisma.coupon.createMany({ data: DEFAULT_COUPONS });
      coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
    }

    return coupons as unknown as Coupon[];
  } catch (_error) {
    return [];
  }
}

// Mirrors GET /api/size-charts: seeds the presets when the table is empty and
// parses the stored JSON columns for client consumption.
async function loadSizeCharts(): Promise<SizeChartTemplate[]> {
  try {
    let charts = await prisma.sizeChartTemplate.findMany();

    if (charts.length === 0) {
      await prisma.sizeChartTemplate.createMany({ data: PRESET_SIZE_CHARTS });
      charts = await prisma.sizeChartTemplate.findMany();
    }

    return charts.map((c) => ({
      id: c.id,
      name: c.name,
      headers: typeof c.headers === "string" ? JSON.parse(c.headers) : (c.headers as unknown as string[]),
      rows: typeof c.rows === "string" ? JSON.parse(c.rows) : (c.rows as unknown as Record<string, string>[]),
      guideImage: c.guideImage || undefined,
      instructions: c.instructions || undefined,
    }));
  } catch (_error) {
    return [];
  }
}

export async function GET() {
  const [products, storeSettings, shippingZones, coupons, sizeCharts] = await Promise.all([
    loadProducts(),
    loadSettings(),
    loadShippingZones(),
    loadCoupons(),
    loadSizeCharts(),
  ]);

  return NextResponse.json({ products, storeSettings, shippingZones, coupons, sizeCharts });
}
