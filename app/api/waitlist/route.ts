// app/api/waitlist/route.ts
// This API endpoint manages the product waitlist functionality. It allows
// customers to register their interest in out-of-stock products by providing
// their email address, and optionally, a specific variant and size. Admin users
// can retrieve all waitlist entries and delete them. The POST endpoint checks
// for duplicate entries to prevent the same user from signing up multiple times
// for the same product variant combination.

import { NextResponse, type NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { z } from "zod";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

// GET handler: retrieves all waitlist entries, ordered by date descending.
// Accessible only to admin users.
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const list = await prisma.waitlist.findMany({
      orderBy: { date: "desc" },
    });
    return NextResponse.json(list);
  } catch (error) {
    return handleApiError(error, "Fetch Waitlist");
  }
}

// POST handler: adds a new entry to the waitlist for a specific product.
// The duplicate pre-check gives a friendly 409; the composite unique index on
// (productId, email, variant, size) is the source of truth against concurrent
// POST races and surfaces as P2002 -> 409.

const waitlistInputSchema = z.object({
  productId: z.coerce.number().int().positive(),
  email: z.string().trim().email(),
  variant: z.string().trim().max(80).optional(),
  size: z.string().trim().max(80).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const limited = rateLimitResponse(await rateLimit(request, "form"));
    if (limited) return limited;

    const parsed = waitlistInputSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json({ error: "A valid email and Product ID are required" }, { status: 400 });
    }

    const productId = parsed.data.productId;
    const cleanEmail = parsed.data.email.trim().toLowerCase();
    // Normalized to empty strings (not null) so the composite unique index
    // treats "no variant/size" as an equal, deduplicatable value.
    const variant = parsed.data.variant || "";
    const size = parsed.data.size || "";

    // Reject unknown products up front instead of letting the foreign key
    // surface as a 500.
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    // Check if the user is already registered for this product variant.
    const existing = await prisma.waitlist.findFirst({
      where: {
        productId,
        email: cleanEmail,
        variant,
        size,
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "You are already registered on the waitlist for this specific item!" },
        { status: 409 }
      );
    }

    // Create the new waitlist entry.
    const newEntry = await prisma.waitlist.create({
      data: {
        productId,
        email: cleanEmail,
        variant,
        size,
      },
    });

    return NextResponse.json({ success: true, data: newEntry });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002") {
      return NextResponse.json(
        { error: "You are already registered on the waitlist for this specific item!" },
        { status: 409 }
      );
    }
    return handleApiError(error, "Join Waitlist");
  }
}

// DELETE handler: removes a waitlist entry by its ID. Admin only.
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    await prisma.waitlist.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete Waitlist Entry");
  }
}

export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = z.object({ id: z.string().min(1).max(80) }).parse(await request.json());

    const entry = await prisma.waitlist.findUnique({ where: { id } });
    if (!entry) return NextResponse.json({ error: "Entry not found" }, { status: 404 });

    const product = await prisma.product.findUnique({ where: { id: entry.productId } });
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

    const { sendBackInStockEmail } = await import("@/lib/notifications");
    const dispatched = await sendBackInStockEmail(
      entry.email,
      product.title,
      product.id,
      product.image,
      entry.variant || undefined,
      entry.size || undefined
    );

    // Only mark the entry "Notified" after a real send, so a failed dispatch
    // stays "Pending" and can be retried instead of being silently lost.
    if (!dispatched) {
      return NextResponse.json(
        { error: "Email could not be dispatched. Check the store email settings and try again." },
        { status: 502 }
      );
    }

    const updated = await prisma.waitlist.update({
      where: { id },
      data: { status: "Notified" },
    });

    return NextResponse.json({ success: true, entry: updated });
  } catch (error) {
    return handleApiError(error, "Dispatch Restock Email");
  }
}
