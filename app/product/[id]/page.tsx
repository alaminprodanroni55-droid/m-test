// app/product/[id]/page.tsx
//
// Server entry for the product detail page. Builds OpenGraph/Twitter
// metadata, emits a JSON-LD Product schema, and pre-fetches everything the
// client needs (product, related items, outlets, size charts, first 5
// reviews/questions) so the PDP hydrates in one shot.
//
// Every DB read has a static-catalog fallback so the page keeps rendering
// in environments where the database isn't reachable yet.

export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetailClient from "./ProductDetailClient";
import { prisma } from "@/lib/prisma";
import { 
  getCachedSingleProduct, 
  getCachedProducts, 
  getCachedStoreSettings, 
  getCachedStoreOutlets, 
  getCachedSizeCharts 
} from "@/lib/cachedData";
import { PRODUCTS_DATA } from "@/lib/data";
import { stringifyJsonLd } from "@/lib/json-ld";
import { DEMO_SIZE_CHARTS, DEMO_OUTLETS } from "@/lib/demoData";
import type { Product, StoreOutlet, StoreSettings, SizeChartTemplate, ProductReview, ProductQuestion } from "@/types/ecommerce";

// Picks the right base URL for canonical/OG links depending on where we're
// running: explicit NEXTAUTH_URL, Vercel preview URL, or a placeholder.
function getBaseUrl(): string {
  if (process.env.NEXTAUTH_URL) return process.env.NEXTAUTH_URL.replace(/\/$/, "");
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "https://your-domain.vercel.app";
}

export async function generateMetadata(
  props: {
    params: Promise<{ id: string }>;
  }
): Promise<Metadata> {
  const params = await props.params;
  const productId = Number(params.id);
  let brandName = "Atelier";
  let product: Product | null = null;

  if (isNaN(productId)) {
    return { title: `Masterpiece Not Found | ${brandName}` };
  }

  try {
    const [dbProduct, settings] = await Promise.all([
      getCachedSingleProduct(productId),
      getCachedStoreSettings(),
    ]);

    if (settings?.storeName) {
      brandName = settings.storeName;
    }
    if (dbProduct) {
      product = dbProduct;
    }
  } catch (_error) {
    // DB unreachable — the static fallback below still produces valid metadata.
  }

  // Fall back to the static catalog when the DB didn't return the product.
  if (!product) {
    product = PRODUCTS_DATA.find((p) => p.id === productId) || null;
  }

  if (!product) {
    return {
      title: `Masterpiece Not Found | ${brandName}`,
      description: "The requested luxury masterpiece was not found in our directory.",
    };
  }

  const baseUrl = getBaseUrl();
  const title = `${product.title} — ${product.category}`;
  const description = product.details || `Discover ${product.title} at ${brandName}.`;

  return {
    title,
    description,
    alternates: {
      canonical: `${baseUrl}/product/${product.id}`,
    },
    openGraph: {
      title: `${product.title} | ${brandName} Luxury`,
      description,
      url: `${baseUrl}/product/${product.id}`,
      siteName: `${brandName} Ateliers`,
      images: [{ url: product.image, width: 1200, height: 630, alt: product.title }],
      locale: "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [product.image],
    },
  };
}

export default async function ProductPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const productId = Number(params.id);
  if (isNaN(productId)) notFound();

  let product: Product | null = null;
  let allProducts: Product[] = PRODUCTS_DATA;
  let dbStoreSettings: StoreSettings | null = null;
  let dbOutlets: StoreOutlet[] = DEMO_OUTLETS as unknown as StoreOutlet[];
  let sizeCharts: SizeChartTemplate[] = DEMO_SIZE_CHARTS as unknown as SizeChartTemplate[];

  // Declared here (not inside the try) so the catch branch can still read them.
  let initialReviews: ProductReview[] = [];
  let initialQuestions: ProductQuestion[] = [];

  try {
    // One parallel batch for the catalog, settings, and the first page of
    // reviews/questions that the client renders on mount.
    const [fetchedProduct, fetchedProducts, settings, outlets, charts, initialReviewsDb, initialQuestionsDb] = await Promise.all([
      getCachedSingleProduct(productId),
      getCachedProducts(),
      getCachedStoreSettings(),
      getCachedStoreOutlets(),
      getCachedSizeCharts(),
      prisma.review.findMany({
        where: { productId, status: "Approved" },
        take: 5,
        orderBy: { date: "desc" },
      }).catch(() => []),
      prisma.question.findMany({
        where: { productId, status: "Approved" },
        take: 5,
        include: { answers: { where: { status: "Approved" }, orderBy: { date: "asc" } } },
        orderBy: { date: "desc" },
      }).catch(() => []),
    ]);

    if (fetchedProduct) product = fetchedProduct;
    if (fetchedProducts && fetchedProducts.length > 0) allProducts = fetchedProducts;
    if (settings) dbStoreSettings = settings as unknown as StoreSettings;
    if (outlets && outlets.length > 0) dbOutlets = outlets as unknown as StoreOutlet[];
    if (charts && charts.length > 0) sizeCharts = charts as unknown as SizeChartTemplate[];

    // Serialize dates and JSON-string fields so the client receives plain
    // strings — Prisma returns Date objects and raw JSON strings which would
    // otherwise break React Server Component serialization.
    initialReviews = (initialReviewsDb || []).map((r) => ({
      ...r,
      date: r.date ? new Date(r.date).toISOString() : new Date().toISOString(),
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
      images: typeof r.images === "string" ? JSON.parse(r.images) : r.images,
      videos: typeof r.videos === "string" ? JSON.parse(r.videos) : r.videos,
    }));

    initialQuestions = (initialQuestionsDb || []).map((q) => ({
      ...q,
      date: q.date ? new Date(q.date).toISOString() : new Date().toISOString(),
      createdAt: q.createdAt ? new Date(q.createdAt).toISOString() : new Date().toISOString(),
      answers: (q.answers || []).map((a) => ({
        ...a,
        date: a.date ? new Date(a.date).toISOString() : new Date().toISOString(),
        createdAt: a.createdAt ? new Date(a.createdAt).toISOString() : new Date().toISOString(),
      })),
    }));
  } catch (_error) {
    // The static catalog below will still serve the page; log so ops can
    // see the DB outage in server logs.
    console.warn(
      `⚠️ [Maison PDP] Database unreachable for product #${productId}. Serving demo fallback dataset.`
    );
  }

  // Fallback to static catalog if the DB didn't have this product.
  if (!product) {
    product = allProducts.find((p) => p.id === productId) || null;
  }

  // Missing from both DB and static catalog → render the 404 page.
  if (!product) notFound();

  // Only same-category items count as related; when the product itself has
  // no category the client hook pads the band with closest-in-price picks.
  const relatedProducts = product?.category
    ? allProducts
        .filter(
          (p) =>
            p.id !== productId &&
            p.category?.toLowerCase().trim() === product?.category?.toLowerCase().trim()
        )
        .slice(0, 6)
    : [];

  const baseUrl = getBaseUrl();
  const brandName = dbStoreSettings?.storeName || "Maison";

  // Availability mirrors the real variant/SKU stock; no stock data at all
  // means the store doesn't track it per-variant, so the item stays listed.
  const trackedStocks: number[] = [];
  (product.variants || []).forEach((v) => {
    if (typeof v.stock === "number") trackedStocks.push(v.stock);
  });
  (product.skus || []).forEach((s) => {
    if (typeof s.stock === "number") trackedStocks.push(s.stock);
  });
  const isInStock = trackedStocks.length === 0 || trackedStocks.some((s) => s > 0);

  // Rich snippet for Google Search — helps product pages show price/stock
  // in SERP cards.
  const productJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    image: [product.image],
    description: product.details || `Discover ${product.title} at ${brandName}.`,
    sku: product.sku || `MS-${product.id}`,
    brand: { "@type": "Brand", name: brandName },
    offers: {
      "@type": "Offer",
      url: `${baseUrl}/product/${product.id}`,
      priceCurrency: dbStoreSettings?.currencyCode || "USD",
      price: product.price,
      availability: isInStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  if (product.reviewsCount > 0 && product.rating > 0) {
    productJsonLd.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: product.rating,
      reviewCount: product.reviewsCount,
    };
  }

  return (
    <>
      <script
        type="application/ld+json"

        dangerouslySetInnerHTML={{ __html: stringifyJsonLd(productJsonLd) }}
      />
      <ProductDetailClient
        productId={String(productId)}
        staticProduct={product}
        initialRelatedProducts={relatedProducts}
        initialOutlets={dbOutlets}
        initialSizeCharts={sizeCharts}
        initialStoreSettings={dbStoreSettings as unknown as StoreSettings}
        initialReviews={initialReviews}
        initialQuestions={initialQuestions}
      />
    </>
  );
}
