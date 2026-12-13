// app/api/admin/patrons/route.ts
import { requireAdmin } from "@/lib/api/requireAdmin";
// This API endpoint provides administrative CRUD operations for patron (user)
// accounts. It supports fetching all patrons, updating wallet balances and
// account status, and deleting patron records. All endpoints require admin
// authentication via NextAuth.

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { handleApiError } from "@/lib/error-handler";
import { isDemoAccountEmail, DEMO_ACCOUNT_PROTECTED_MESSAGE } from "@/lib/demo-guard";

export const dynamic = "force-dynamic";

const PatronPatchSchema = z.object({
  id: z.string().min(1).max(80),
  adjustment: z.number().finite().min(-1_000_000).max(1_000_000).optional(),
  status: z.enum(["Active", "Suspended"]).optional(),
});

// GET handler: retrieves all patron records from the database,
// ordered by their join date in ascending order.
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const patrons = await prisma.user.findMany({
      orderBy: { joinedDate: "asc" },
    });
    return NextResponse.json(patrons);
  } catch (error) {
    return handleApiError(error, "Fetch Patrons");
  }
}

// PATCH handler: updates a patron's balance and/or account status.
// Expects either an "adjustment" (numeric, can be positive or negative) and/or
// a "status" string in the request body.
export async function PATCH(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { id, adjustment, status } = PatronPatchSchema.parse(await request.json());

    // Suspending or tinkering with a demo account would break the one-click
    // demo login, so demo deployments shield them entirely.
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json({ error: "Patron not found." }, { status: 404 });
    }
    if (isDemoAccountEmail(target.email)) {
      return NextResponse.json({ error: DEMO_ACCOUNT_PROTECTED_MESSAGE }, { status: 403 });
    }

    const updateData: Prisma.UserUpdateInput = {};

    // Balance is clamped at zero server-side so a deduction larger than the
    // stored balance can never persist a negative wallet credit. The absolute
    // set (instead of an increment) is what enforces the floor in the DB.
    if (typeof adjustment === "number") {
      updateData.balance = Math.max(0, Number(target.balance || 0) + adjustment);
    }
    // If a status is provided, update the account status.
    if (status) {
      updateData.status = status;
    }

    const updatedPatron = await prisma.user.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(updatedPatron);
  } catch (error) {
    return handleApiError(error, "Update Patron");
  }
}

// DELETE handler: permanently removes a patron account from the database
// by the provided ID query parameter.
export async function DELETE(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Patron ID required" }, { status: 400 });

    // Demo accounts anchor the demo login flow and must survive demo sessions.
    const target = await prisma.user.findUnique({ where: { id } });
    if (target && isDemoAccountEmail(target.email)) {
      return NextResponse.json({ error: DEMO_ACCOUNT_PROTECTED_MESSAGE }, { status: 403 });
    }

    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete Patron");
  }
}
