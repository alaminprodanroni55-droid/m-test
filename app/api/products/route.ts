// app/api/products/route.ts
// This API endpoint manages the product catalog with full CRUD operations.
// It handles fetching all products (public), and creating, updating, and
// deleting products (admin only). On product updates, it automatically checks
// for stock restocking and sends email notifications to waitlisted customers.
// All operations include on-demand cache invalidation using Next.js revalidateTag.

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { revalidateTag } from "next/cache";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendBackInStockEmail } from "@/lib/notifications";
import { 
  parseProductJSON, 
  parseProductsArray, 
  stringifyProductJSON 
} from "@/lib/productSerializer";
import { ProductSchema, ProductUpdateSchema } from "@/lib/validations";
import { handleApiError } from "@/lib/error-handler";
import type { Variant } from "@/types/ecommerce";

export const dynamic = "force-dynamic";

// GET handler: retrieves all products from the database, ordered by ID descending.
// Products are parsed to ensure JSON fields (variants, sizes, etc.) are properly
// converted from stored JSON strings to JavaScript objects.
export async function GET() {
  try {
    const dbProducts = await prisma.product.findMany({
      orderBy: { id: "desc" },
    });

    return NextResponse.json(parseProductsArray(dbProducts));
  } catch (error) {
    return handleApiError(error, "Fetch Products");
  }
}

// POST handler: creates a new product. Admin only.
// Validates input using ProductSchema, serializes JSON fields for database storage,
// and revalidates the products cache so the new product appears immediately.
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const validData = ProductSchema.parse(body);
    const dbPayload = stringifyProductJSON(validData as unknown as Record<string, unknown>);

    let createdProduct;
    try {
      createdProduct = await prisma.product.create({
        data: {
          ...dbPayload,
          rating: 0,
          reviewsCount: 0,
        },
      });
    } catch (dbErr) {
      const dbErrorCode = (dbErr as { code?: string })?.code;
      if (dbErrorCode === "P2002" || String((dbErr as Error)?.message).includes("Product_pkey")) {
        
        await prisma.$executeRawUnsafe(
          `SELECT setval(pg_get_serial_sequence('"Product"', 'id'), coalesce(max(id)+1, 1), false) FROM "Product";`
        );
        createdProduct = await prisma.product.create({
          data: {
            ...dbPayload,
            rating: 0,
            reviewsCount: 0,
          },
        });
      } else {
        throw dbErr;
      }
    }

    // Revalidate the products cache so the new product appears on the frontend.
    revalidateTag("products");

    return NextResponse.json(parseProductJSON(createdProduct));
  } catch (error) {
    return handleApiError(error, "Create Product");
  }
}

// PATCH handler: updates an existing product. Admin only.
// Validates input, serializes JSON fields, updates the database, and checks for
// stock restocking from zero to a positive value. If restocking occurs, it sends
// back-in-stock notifications to all waitlisted customers for that product.
export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const validData = ProductUpdateSchema.parse(body);
    const { id, ...data } = validData;
    const numericId = Number(id);

    if (!Number.isInteger(numericId) || numericId <= 0) {
      return NextResponse.json({ error: "A valid product ID is required" }, { status: 400 });
    }

    // Retrieve the previous product state to detect stock changes.
    const previousProduct = await prisma.product.findUnique({
      where: { id: numericId },
    });

    if (!previousProduct) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const dbPayload = stringifyProductJSON(data as unknown as Record<string, unknown>);

    const updatedProduct = await prisma.product.update({
      where: { id: numericId },
      data: dbPayload,
    });

    // Check if the product was restocked from zero and trigger waitlist notifications.
    if (previousProduct && updatedProduct) {
      const prevParsed = parseProductJSON(previousProduct);
      const nextParsed = parseProductJSON(updatedProduct);

      const prevStockSum = Array.isArray(prevParsed.variants)
        ? prevParsed.variants.reduce((sum: number, v: Variant) => sum + (Number(v.stock) || 0), 0)
        : 0;

      const nextStockSum = Array.isArray(nextParsed.variants)
        ? nextParsed.variants.reduce((sum: number, v: Variant) => sum + (Number(v.stock) || 0), 0)
        : 0;

      const isRestockedFromZero = prevStockSum === 0 && nextStockSum > 0;

      if (isRestockedFromZero) {
        const waitlistEntries = await prisma.waitlist.findMany({
          where: { productId: numericId, status: "Pending" },
        });

        if (waitlistEntries.length > 0) {
          // Only entries whose email actually dispatched are marked "Notified";
          // failed sends stay "Pending" so they can be retried from the
          // admin Priority Waitlist tab.
          const notifiedIds: string[] = [];
          for (const entry of waitlistEntries) {
            const dispatched = await sendBackInStockEmail(
              entry.email,
              updatedProduct.title,
              updatedProduct.id,
              updatedProduct.image,
              entry.variant || undefined,
              entry.size || undefined
            );
            if (dispatched) {
              notifiedIds.push(entry.id);
            }
          }

          if (notifiedIds.length > 0) {
            await prisma.waitlist.updateMany({
              where: { id: { in: notifiedIds } },
              data: { status: "Notified" },
            });
          }
        }
      }
    }

    // Revalidate product caches: the main product list and the specific product page.
    revalidateTag("products");
    revalidateTag(`product-${numericId}`);

    return NextResponse.json(parseProductJSON(updatedProduct));
  } catch (error) {
    return handleApiError(error, "Update Product");
  }
}

// DELETE handler: permanently removes a product by ID. Admin only.
// Revalidates the cache to remove the product from all views immediately.
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Product ID is required" }, { status: 400 });

    const numericId = Number(id);

    if (!Number.isInteger(numericId) || numericId <= 0) {
      return NextResponse.json({ error: "A valid product ID is required" }, { status: 400 });
    }

    const existingProduct = await prisma.product.findUnique({
      where: { id: numericId },
    });
    if (!existingProduct) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    await prisma.product.delete({ 
      where: { id: numericId } 
    });

    // Revalidate caches to remove the product from the frontend.
    revalidateTag("products");
    revalidateTag(`product-${numericId}`);

    return NextResponse.json({ 
      success: true, 
      message: "Product deleted and cache purged successfully." 
    });
  } catch (error) {
    return handleApiError(error, "Delete Product");
  }
}
