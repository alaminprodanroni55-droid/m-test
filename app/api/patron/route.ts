import type { Prisma } from "@prisma/client";
// app/api/patron/route.ts
// This API endpoint manages authenticated patron (user) operations including
// profile retrieval, profile updates (including password change), and address
// management (create, update, delete). All operations are protected by session
// authentication and include anti-IDOR checks to ensure users can only access
// their own data.

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/password";
import { handleApiError } from "@/lib/error-handler";
import { isDemoAccountEmail, DEMO_ACCOUNT_PROTECTED_MESSAGE } from "@/lib/demo-guard";
import { z } from "zod";

export const dynamic = "force-dynamic";

// Lightweight wishlist snapshot (same shape the client keeps in browser
// storage). Validated so arbitrary payloads cannot be parked in the database.
const WishlistItemSchema = z.object({
  id: z.number(),
  title: z.string().max(300),
  price: z.number().nonnegative(),
  oldPrice: z.number().nullable().optional(),
  image: z.string().max(2000),
  category: z.string().max(200).optional(),
  rating: z.number().optional(),
  reviewsCount: z.number().optional(),
  variants: z.array(z.object({ color: z.string().max(100), image: z.string().max(2000) })).max(10).optional(),
  sizes: z.array(z.string().max(100)).max(50).optional(),
});

const WishlistSyncSchema = z.array(WishlistItemSchema).max(100);

// Zod schemas for input validation.
const ProfileUpdateSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100).optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  image: z.string().trim().url("Invalid image URL").or(z.literal("")).optional().nullable(),
  password: z.string().min(8, "New password must be at least 8 characters long").optional(),
  currentPassword: z.string().min(1).optional(),
  wishlist: WishlistSyncSchema.optional(),
});

const AddressSchema = z.object({
  id: z.string().optional(),
  type: z.enum(["Shipping", "Billing"]).default("Shipping"),
  name: z.string().trim().min(2, "Recipient name is required").max(100),
  street: z.string().trim().min(3, "Street address is required").max(200),
  city: z.string().trim().min(2, "City is required").max(100),
  postcode: z.string().trim().min(2, "Postcode is required").max(20),
  phone: z.string().trim().min(5, "Contact phone is required").max(30),
});

// Helper to retrieve the authenticated patron with error handling.
async function getAuthenticatedPatron() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return { error: "Unauthorized. Please log in to your account.", status: 401, user: null };
  }

  const cleanEmail = session.user.email.trim().toLowerCase();
  const user = await prisma.user.findFirst({
    where: { email: { equals: cleanEmail, mode: "insensitive" } },
  });

  if (!user) {
    return { error: "Patron account not found in registry.", status: 404, user: null };
  }

  if (user.status === "Suspended") {
    return { error: "Your account is currently suspended. Contact concierge desk.", status: 403, user: null };
  }

  return { error: null, status: 200, user };
}

// GET handler: retrieves the authenticated patron's profile, addresses, and orders.
export async function GET() {
  try {
    const auth = await getAuthenticatedPatron();
    if (auth.error || !auth.user) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { user } = auth;

    // Fetch the user's addresses, orders, and wallet ledger in parallel.
    const [addresses, orders, walletTransactions] = await Promise.all([
      prisma.address.findMany({
        where: { userId: user.id },
        orderBy: { id: "desc" },
      }),
      prisma.order.findMany({
        where: { email: { equals: user.email!, mode: "insensitive" } },
        orderBy: { date: "desc" },
      }),
      prisma.walletTransaction.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
    ]);

    // Omit the password hash from the response for security.
    const { passwordHash: _passwordHash, wishlistJson: _wishlistJson, ...safeUserData } = user;

    // Parse the stored wishlist snapshot for the client-side sync merge.
    let wishlist: unknown[] = [];
    try {
      const parsed = user.wishlistJson ? JSON.parse(user.wishlistJson) : [];
      if (Array.isArray(parsed)) wishlist = parsed;
    } catch {
      wishlist = [];
    }

    return NextResponse.json({
      ...safeUserData,
      demoProtected: isDemoAccountEmail(user.email),
      addresses,
      orders,
      walletTransactions,
      wishlist,
    });
  } catch (error) {
    return handleApiError(error, "Fetch Patron Profile");
  }
}

// PUT handler: updates the patron's profile information (name, phone, image, password).
export async function PUT(request: Request) {
  try {
    const auth = await getAuthenticatedPatron();
    if (auth.error || !auth.user) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await request.json();
    const validData = ProfileUpdateSchema.parse(body);

    // Demo accounts anchor the one-click demo login and the documented
    // fallback credentials, so their password stays locked in demo mode.
    if (validData.password && isDemoAccountEmail(auth.user?.email)) {
      return NextResponse.json({ error: DEMO_ACCOUNT_PROTECTED_MESSAGE }, { status: 403 });
    }

    // A password change must re-authenticate the caller with the current
    // password; the target user always comes from the session, never the body.
    if (validData.password) {
      if (!validData.currentPassword || !auth.user.passwordHash) {
        return NextResponse.json(
          { error: "Current password is required to change your password." },
          { status: 403 }
        );
      }
      const currentValid = await verifyPassword(validData.currentPassword, auth.user.passwordHash);
      if (!currentValid) {
        return NextResponse.json(
          { error: "Your current password is incorrect." },
          { status: 403 }
        );
      }
    }

    const updatePayload: Prisma.UserUpdateInput = {};

    if (validData.name !== undefined) updatePayload.name = validData.name;
    if (validData.phone !== undefined) updatePayload.phone = validData.phone;
    if (validData.image !== undefined) updatePayload.image = validData.image;
    if (validData.wishlist !== undefined) {
      updatePayload.wishlistJson = JSON.stringify(validData.wishlist);
    }

    // If a password is provided, hash it securely before updating and bump
    // the session version so every other session for this account dies.
    if (validData.password) {
      updatePayload.passwordHash = await hashPassword(validData.password);
      updatePayload.sessionVersion = { increment: 1 };
    }

    const updatedUser = await prisma.user.update({
      where: { id: auth.user.id },
      data: updatePayload,
      include: { addresses: true },
    });

    const { passwordHash: _passwordHash, wishlistJson: _wishlistJson, ...safeUserData } = updatedUser;
    return NextResponse.json(safeUserData);
  } catch (error) {
    return handleApiError(error, "Update Patron Profile");
  }
}

// POST handler: creates a new address or updates an existing one (with ownership validation).
export async function POST(request: Request) {
  try {
    const auth = await getAuthenticatedPatron();
    if (auth.error || !auth.user) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await request.json();
    const validData = AddressSchema.parse(body);

    // If an ID is provided, attempt to update the address.
    if (validData.id) {
      // Verify that the address belongs to the authenticated user (anti-IDOR).
      const existingAddress = await prisma.address.findFirst({
        where: { id: validData.id, userId: auth.user.id },
      });

      if (!existingAddress) {
        return NextResponse.json(
          { error: "Address record not found or access unauthorized." },
          { status: 403 }
        );
      }

      const updatedAddress = await prisma.address.update({
        where: { id: validData.id },
        data: {
          type: validData.type,
          name: validData.name,
          street: validData.street,
          city: validData.city,
          postcode: validData.postcode,
          phone: validData.phone,
        },
      });

      return NextResponse.json(updatedAddress);
    }

    // Otherwise, create a new address linked to the authenticated user.
    const newAddress = await prisma.address.create({
      data: {
        type: validData.type,
        name: validData.name,
        street: validData.street,
        city: validData.city,
        postcode: validData.postcode,
        phone: validData.phone,
        userId: auth.user.id,
      },
    });

    return NextResponse.json(newAddress);
  } catch (error) {
    return handleApiError(error, "Manage Patron Address");
  }
}

// DELETE handler: removes an address only if it belongs to the authenticated user.
export async function DELETE(request: Request) {
  try {
    const auth = await getAuthenticatedPatron();
    if (auth.error || !auth.user) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(request.url);
    const addressId = searchParams.get("addressId");

    if (!addressId) {
      return NextResponse.json({ error: "Address ID is required." }, { status: 400 });
    }

    // Delete the address only if it matches both the ID and the user ID.
    const deleteResult = await prisma.address.deleteMany({
      where: {
        id: addressId,
        userId: auth.user.id,
      },
    });

    if (deleteResult.count === 0) {
      return NextResponse.json(
        { error: "Address not found or unauthorized to delete." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: "Address deleted successfully." });
  } catch (error) {
    return handleApiError(error, "Delete Patron Address");
  }
}
