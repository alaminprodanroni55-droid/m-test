// app/api/size-charts/route.ts
// This API endpoint manages size chart templates used for product sizing guidance.
// It provides GET (public) to retrieve all size chart templates (with default presets
// seeded if none exist), and POST, PATCH, DELETE endpoints restricted to admin users
// for creating, updating, and removing size charts. The data includes headers, rows,
// an optiৎ ষonal guide image, and instructions.

import { NextResponse } from "next/server";
import { z } from "zod";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";
import { PRESET_SIZE_CHARTS } from "@/lib/seedData";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

const SizeChartSchema = z.object({
  name: z.string().min(1).max(200),
  headers: z.array(z.string().max(120)).max(30).default([]),
  rows: z
    .array(z.record(z.string().max(120), z.union([z.string().max(200), z.number()])))
    .max(60)
    .default([]),
  guideImage: z.union([z.string().max(2000), z.null()]).optional(),
  instructions: z.union([z.string().max(6000), z.null()]).optional(),
});

const SizeChartPatchSchema = SizeChartSchema.partial().and(
  z.object({ id: z.string().min(1).max(80) })
);

// GET handler: retrieves all size chart templates from the database.
// If no charts exist, seeds the preset charts and returns them.
// JSON fields (headers, rows) are parsed to arrays/objects for client consumption.
export async function GET() {
  try {
    let charts = await prisma.sizeChartTemplate.findMany();
    if (charts.length === 0) {
      await prisma.sizeChartTemplate.createMany({ data: PRESET_SIZE_CHARTS });
      charts = await prisma.sizeChartTemplate.findMany();
    }

    const parsedCharts = charts.map(c => ({
      id: c.id,
      name: c.name,
      headers: typeof c.headers === "string" ? JSON.parse(c.headers) : (c.headers as unknown as string[]),
      rows: typeof c.rows === "string" ? JSON.parse(c.rows) : (c.rows as unknown as Record<string, string>[]),
      guideImage: c.guideImage || undefined,
      instructions: c.instructions || undefined,
      translations: c.translations ?? null
    }));

    return NextResponse.json(parsedCharts);
  } catch (error) {
    return handleApiError(error, "Fetch Size Charts");
  }
}

// POST handler: creates a new size chart template. Admin only.
// Expects name, headers array, rows array, and optional guideImage/instructions.
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = SizeChartSchema.parse(await request.json());
    const newChart = await prisma.sizeChartTemplate.create({
      data: {
        name: body.name,
        headers: body.headers as unknown as Prisma.InputJsonValue,
        rows: body.rows as unknown as Prisma.InputJsonValue,
        guideImage: body.guideImage || null,
        instructions: body.instructions || null,
      }
    });

    return NextResponse.json({
      id: newChart.id,
      name: newChart.name,
      headers: typeof newChart.headers === "string" ? JSON.parse(newChart.headers) : newChart.headers,
      rows: typeof newChart.rows === "string" ? JSON.parse(newChart.rows) : newChart.rows,
      guideImage: newChart.guideImage || undefined,
      instructions: newChart.instructions || undefined
    });
  } catch (error) {
    return handleApiError(error, "Create Size Chart");
  }
}

// PATCH handler: updates an existing size chart template by ID. Admin only.
// Accepts partial updates; only provided fields will be updated.
export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, ...data } = SizeChartPatchSchema.parse(await request.json());

    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    const updatedChart = await prisma.sizeChartTemplate.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.headers !== undefined && { headers: data.headers as unknown as Prisma.InputJsonValue }),
        ...(data.rows !== undefined && { rows: data.rows as unknown as Prisma.InputJsonValue }),
        ...(data.guideImage !== undefined && { guideImage: data.guideImage || null }),
        ...(data.instructions !== undefined && { instructions: data.instructions || null }),
      }
    });

    return NextResponse.json({
      id: updatedChart.id,
      name: updatedChart.name,
      headers: typeof updatedChart.headers === "string" ? JSON.parse(updatedChart.headers) : updatedChart.headers,
      rows: typeof updatedChart.rows === "string" ? JSON.parse(updatedChart.rows) : updatedChart.rows,
      guideImage: updatedChart.guideImage || undefined,
      instructions: updatedChart.instructions || undefined
    });
  } catch (error) {
    return handleApiError(error, "Update Size Chart");
  }
}

// DELETE handler: permanently removes a size chart template by ID. Admin only.
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    await prisma.sizeChartTemplate.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete Size Chart");
  }
}
 
