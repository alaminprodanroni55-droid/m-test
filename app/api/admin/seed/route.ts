// app/api/admin/seed/route.ts
import { requireAdmin } from "@/lib/api/requireAdmin";
import { NextResponse } from "next/server";
import { revalidateTag, revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";
import {
  DEMO_SIZE_CHARTS,
  DEMO_BLOGS,
  DEMO_PRODUCTS,
  DEMO_OUTLETS,
  DEMO_SHIPPING_ZONES,
  DEMO_REVIEWS,
  DEMO_QUESTIONS,
} from "@/lib/demoData";

export const dynamic = "force-dynamic";

type DemoSeedProduct = {
  id: number;
  sku?: string;
  image: string;
  category: string;
  title: string;
  price: number | string;
  oldPrice?: number | string | null;
  rating?: number | string;
  reviewsCount?: number;
  soldLast24h?: number | string | null;
  details?: string | null;
  care?: string | null;
  isFlashSale?: boolean;
  isTrending?: boolean;
  isDealOfTheDay?: boolean;
  sizeChartTemplateId?: string | null;
  variants: unknown;
  sizes?: unknown;
  bundleConfig?: unknown;
  badgeText?: string | null;
  privateServicesEnabled?: boolean;
  giftWrapAllowed?: boolean;
  monogramAllowed?: boolean;
  monogramX?: number;
  monogramY?: number;
  monogramWidth?: number;
  monogramRotation?: number;
  mtmAllowed?: boolean;
  arEnabled?: boolean;
  arGltfUrl?: string | null;
  arUsdzUrl?: string | null;
  threeSixtyEnabled?: boolean;
  attributes?: unknown;
  skus?: unknown;
  richDetails?: unknown;
  tabs?: unknown;
  mixAndMatchConfig?: unknown;
  passportConfig?: unknown;
  sourcingConfig?: unknown;
  fbtConfig?: unknown;
  customTrustBadges?: unknown;
  threeSixtyFrames?: unknown;
};

// Helper function to safely parse stringified JSON values for PostgreSQL JSONB columns
function parseJsonField(val: unknown) {
  if (typeof val === "string") {
    try {
      return JSON.parse(val);
    } catch {
      return val;
    }
  }
  return val;
}

// Status probe for the dashboard: reports whether reseeding is currently
// permitted so the UI can disable the button with a clear reason instead of
// letting the admin discover a 403 toast after clicking.
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  const enabled =
    process.env.NODE_ENV !== "production" ||
    process.env.ALLOW_DEMO_RESEED === "true";

  return NextResponse.json({ enabled });
}

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  // 1. Verify that the requesting user has administrator credentials

  // 2. Defence in depth: this endpoint wipes tables before reseeding, so it
  //    stays disabled in production unless explicitly enabled through an env
  //    flag (the npm run seed path is the safe default).
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ALLOW_DEMO_RESEED !== "true"
  ) {
    return NextResponse.json(
      {
        error:
          "Demo reseeding is disabled in production. Set ALLOW_DEMO_RESEED=true in the environment (and keep your admin account protected) to enable it.",
      },
      { status: 403 },
    );
  }

  // 3. Explicit confirmation flag: this endpoint wipes live tables, so the
  //    caller must send { "confirm": true } to prove intent.
  let confirmed = false;
  try {
    const body = await request.json();
    confirmed = body?.confirm === true;
  } catch {
    confirmed = false;
  }
  if (!confirmed) {
    return NextResponse.json(
      {
        error:
          'Confirmation required. Resend the request with { "confirm": true } to wipe and reseed demo content.',
      },
      { status: 400 },
    );
  }

  try {
    // The seed writes the full catalog sequentially inside one transaction.
    // Prisma's interactive-transaction timeout defaults to only 5 seconds,
    // which this workload exceeds - the transaction then aborts mid-flight
    // and every later query fails with "Transaction not found". Allow 3
    // minutes so the seeder can always finish.
    await prisma.$transaction(
      async (tx) => {
      // Serialize concurrent reseeds: two admins (or two tabs) triggering the
      // seeder at the same moment would otherwise race on the shared demo ids
      // and fail one transaction with a unique-constraint error. The
      // transaction-scoped advisory lock pins the seeder to one connection.
      // pg_advisory_xact_lock returns void, which Prisma's $queryRaw cannot
      // deserialize, so the result is cast to text.
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(842137)::text AS "lock"`;

      // 2. Clean up existing records to avoid primary key or foreign key collisions
      await tx.answer.deleteMany({});
      await tx.question.deleteMany({});
      await tx.review.deleteMany({});
      await tx.product.deleteMany({});
      await tx.blogPost.deleteMany({});
      await tx.sizeChartTemplate.deleteMany({});
      await tx.storeOutlet.deleteMany({});

      // 3. Seed Size Chart Templates
      await tx.sizeChartTemplate.createMany({
        data: DEMO_SIZE_CHARTS.map((chart) => ({
          id: chart.id,
          name: chart.name,
          headers: chart.headers as unknown as Prisma.InputJsonValue,
          rows: chart.rows as unknown as Prisma.InputJsonValue,
          guideImage: chart.guideImage || null,
          instructions: chart.instructions || null,
        })),
      });

      // 4. Seed Blog Posts with valid ISO-8601 Date objects to prevent Prisma datetime parser errors
      await tx.blogPost.createMany({
        data: DEMO_BLOGS.map((blog) => ({
          id: blog.id,
          image: blog.image,
          category: blog.category,
          title: blog.title,
          excerpt: blog.excerpt,
          content: blog.content || null,
          date: new Date(blog.date || Date.now()),
        })),
      });

      // 5. Seed Products sequentially ensuring ALL JSONB fields and custom specs are populated
      for (const prod of DEMO_PRODUCTS as unknown as DemoSeedProduct[]) {
        const row = prod;
        await tx.product.create({
          data: {
            id: prod.id,
            sku: prod.sku || null,
            image: prod.image,
            category: prod.category,
            title: prod.title,
            price: Number(prod.price),
            oldPrice: prod.oldPrice ? Number(prod.oldPrice) : null,
            rating: Number(prod.rating || 5.0),
            reviewsCount: Number(prod.reviewsCount || 0),
            soldLast24h: prod.soldLast24h ? Number(prod.soldLast24h) : null,
            details: prod.details || null,
            care: prod.care || null,
            isFlashSale: Boolean(prod.isFlashSale),
            isTrending: Boolean(prod.isTrending),
            isDealOfTheDay: Boolean(prod.isDealOfTheDay),
            badgeText: row.badgeText || null,
            privateServicesEnabled: Boolean(row.privateServicesEnabled ?? true),
            giftWrapAllowed: Boolean(row.giftWrapAllowed ?? true),
            monogramAllowed: Boolean(row.monogramAllowed ?? true),
            monogramX: typeof row.monogramX === "number" ? row.monogramX : null,
            monogramY: typeof row.monogramY === "number" ? row.monogramY : null,
            monogramWidth:
              typeof row.monogramWidth === "number" ? row.monogramWidth : 30,
            monogramRotation:
              typeof row.monogramRotation === "number"
                ? row.monogramRotation
                : 0,
            mtmAllowed: Boolean(row.mtmAllowed),
            arEnabled: Boolean(row.arEnabled ?? true),
            arGltfUrl: row.arGltfUrl || null,
            arUsdzUrl: row.arUsdzUrl || null,
            threeSixtyEnabled: Boolean(row.threeSixtyEnabled ?? false),
            sizeChartTemplateId: prod.sizeChartTemplateId || null,

            // Full JSONB attributes, SKU matrix and rich layout blocks
            variants: parseJsonField(prod.variants) || [],
            sizes: parseJsonField(prod.sizes) || null,
            attributes: parseJsonField(row.attributes) || null,
            skus: parseJsonField(row.skus) || null,
            richDetails: parseJsonField(row.richDetails) || null,
            tabs: parseJsonField(row.tabs) || null,
            bundleConfig: parseJsonField(prod.bundleConfig) || null,
            mixAndMatchConfig: parseJsonField(row.mixAndMatchConfig) || null,
            passportConfig: parseJsonField(row.passportConfig) || null,
            sourcingConfig: parseJsonField(row.sourcingConfig) || null,
            fbtConfig: parseJsonField(row.fbtConfig) || null,
            customTrustBadges: parseJsonField(row.customTrustBadges) || null,
            threeSixtyFrames: parseJsonField(row.threeSixtyFrames) || null,
          },
        });
      }

      // 6. Seed Physical Flagship Outlets
      if (Array.isArray(DEMO_OUTLETS) && DEMO_OUTLETS.length > 0) {
        await tx.storeOutlet.createMany({
          data: DEMO_OUTLETS.map((outlet) => ({
            name: outlet.name,
            city: outlet.city,
            address: outlet.address,
            phone: outlet.phone || null,
            lat: Number(outlet.lat),
            lng: Number(outlet.lng),
            enabled: true,
          })),
        });
      }

      // 7. Seed Shipping Zones
      await tx.shippingZone.deleteMany({});
      await tx.shippingZone.createMany({
        data: DEMO_SHIPPING_ZONES,
      });

      // 8. Seed Customer Reviews
      for (const rev of DEMO_REVIEWS) {
        await tx.review.create({
          data: {
            productId: rev.productId,
            author: rev.author,
            avatar: rev.avatar || null,
            rating: rev.rating,
            title: rev.title,
            content: rev.content,
            verified: rev.verified,
            helpfulCount: rev.helpfulCount,
            response: rev.response || null,
            date: rev.date,
          },
        });
      }

      // 9. Seed Product Q&A and Atelier Answers
      for (const q of DEMO_QUESTIONS) {
        const createdQuestion = await tx.question.create({
          data: {
            productId: q.productId,
            author: q.author,
            avatar: q.avatar || null,
            content: q.content,
            helpfulCount: q.helpfulCount,
            date: q.date,
          },
        });

        if (q.answers && q.answers.length > 0) {
          for (const ans of q.answers) {
            await tx.answer.create({
              data: {
                questionId: createdQuestion.id,
                author: ans.author,
                avatar: ans.avatar || null,
                role: ans.role,
                content: ans.content,
                helpfulCount: ans.helpfulCount,
                date: ans.date,
              },
            });
          }
        }
      }
      },
      { timeout: 180_000, maxWait: 20_000 },
    );

    // 10. Purge Next.js on-demand cache tags so storefront reflects fresh data instantly
    try {
      revalidateTag("products");
      revalidateTag("settings");
      revalidateTag("size-charts");
      revalidateTag("outlets");
      revalidateTag("shipping-zones");
      revalidatePath("/");
      revalidatePath("/shop");
      revalidatePath("/blog");
    } catch (cacheError) {
      console.warn(
        "[Seed API] On-demand cache revalidation notice:",
        cacheError,
      );
    }

    return NextResponse.json({
      success: true,
      message: `Demo content and ${DEMO_PRODUCTS.length} luxury masterpieces successfully loaded into database.`,
    });
  } catch (error) {
    return handleApiError(error, "Seed Demo Content");
  }
}
