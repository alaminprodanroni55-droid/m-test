// app/api/custom-payment-methods/route.ts
// This API endpoint manages custom payment methods such as mobile banking,
// bank transfers, and other offline payment options. It provides full CRUD
// operations with GET (public), and POST, PATCH, DELETE restricted to admin
// users. Default payment methods are returned when the database is empty
// to ensure the checkout flow always has at least one offline option available.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEMO_CUSTOM_GATEWAYS } from "@/lib/demoData";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

const PaymentMethodSchema = z.object({
  name: z.string().min(1).max(200),
  accountInfo: z.string().min(1).max(500),
  instructions: z.string().max(4000).default(""),
  enabled: z.boolean().optional(),
});

const PaymentMethodPatchSchema = PaymentMethodSchema.partial().extend({
  id: z.string().min(1).max(80),
});

// GET handler: retrieves custom instant payment gateways with USA fallbacks
export async function GET() {
  try {
    const methods = await prisma.customPaymentMethod.findMany({
      orderBy: { date: "asc" }
    });

    if (methods.length === 0) {
      return NextResponse.json(DEMO_CUSTOM_GATEWAYS);
    }

    return NextResponse.json(methods);
  } catch (_error) {
    // Return centralized USA demo gateways if database is unreachable
    return NextResponse.json(DEMO_CUSTOM_GATEWAYS);
  }
}

// POST handler: creates a new custom payment method. Admin only.
// The enabled flag defaults to true if not explicitly provided.
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = PaymentMethodSchema.parse(await request.json());
    const newMethod = await prisma.customPaymentMethod.create({
      data: {
        name: body.name,
        accountInfo: body.accountInfo,
        instructions: body.instructions,
        enabled: body.enabled !== false,
      }
    });
    return NextResponse.json(newMethod);
  } catch (error) {
    return handleApiError(error, "Create Custom Payment Method");
  }
}

// PATCH handler: updates an existing custom payment method by ID. Admin only.
// Accepts partial updates; only provided fields will be updated.
export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, ...data } = PaymentMethodPatchSchema.parse(await request.json());

    const updated = await prisma.customPaymentMethod.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.accountInfo && { accountInfo: data.accountInfo }),
        ...(data.instructions !== undefined && { instructions: data.instructions }),
        ...(data.enabled !== undefined && { enabled: !!data.enabled }),
      }
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error, "Update Custom Payment Method");
  }
}

// DELETE handler: permanently removes a custom payment method by ID. Admin only.
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    await prisma.customPaymentMethod.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete Custom Payment Method");
  }
}
