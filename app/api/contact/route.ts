// app/api/contact/route.ts
// This API endpoint manages contact form submissions and customer inquiries.
// It provides POST (public, rate limited) for submitting messages, GET (admin
// only, paginated) for retrieving messages, PATCH (admin only) to advance a
// message through its New -> Read -> Resolved lifecycle, and DELETE (admin
// only) for removing individual messages. Incoming submissions are validated
// with Zod and stored in the database; a Telegram notification is sent to the
// admin channel for immediate alerts.

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ContactSchema } from "@/lib/validations";
import { handleApiError } from "@/lib/error-handler";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { sendAdminTelegramContactAlert } from "@/lib/notifications";

export const dynamic = "force-dynamic";

// Parses a bounded pagination request: `limit` defaults per caller and is
// hard-capped so an unbounded findMany can never ship the whole table.
function parsePagination(searchParams: URLSearchParams, defaultLimit: number, maxLimit: number) {
  const rawLimit = Number(searchParams.get("limit"));
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), maxLimit) : defaultLimit;
  const rawPage = Number(searchParams.get("page"));
  const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;
  return { limit, skip: (page - 1) * limit };
}

// POST handler: validates the contact form data, stores it in the database,
// and triggers a Telegram notification to the admin.
export async function POST(request: NextRequest) {
  try {
    const limited = rateLimitResponse(await rateLimit(request, "form"));
    if (limited) return limited;

    const body = await request.json();

    // Validate the incoming payload against the Zod schema.
    const validData = ContactSchema.parse(body);

    const newMessage = await prisma.contactMessage.create({
      data: {
        name: validData.name,
        email: validData.email,
        subject: validData.subject,
        message: validData.message,
      },
    });

    // Send an instant push notification to the admin Telegram channel.
    await sendAdminTelegramContactAlert(newMessage);

    return NextResponse.json(newMessage);
  } catch (error) {
    return handleApiError(error, "Submit Contact Message");
  }
}

// GET handler: retrieves contact messages ordered by date descending,
// paginated with a hard cap. Accessible only to admin users.
export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const { limit, skip } = parsePagination(searchParams, 100, 500);

    const total = await prisma.contactMessage.count();
    const messages = await prisma.contactMessage.findMany({
      orderBy: { date: "desc" },
      take: limit,
      skip,
    });

    const response = NextResponse.json(messages);
    response.headers.set("X-Total-Count", String(total));
    return response;
  } catch (error) {
    return handleApiError(error, "Fetch Contact Messages");
  }
}

// PATCH handler: advances a message's tracking status (New -> Read ->
// Resolved) so the team can see which correspondences are still open.
// Accessible only to admin users.
export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    const body = z
      .object({ status: z.enum(["New", "Read", "Resolved"]) })
      .parse(await request.json().catch(() => ({})));

    if (!id) {
      return NextResponse.json({ error: "Message ID required" }, { status: 400 });
    }

    const updated = await prisma.contactMessage.update({
      where: { id },
      data: { status: body.status },
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error, "Update Contact Message");
  }
}

// DELETE handler: permanently removes a contact message by its ID.
// Accessible only to admin users.
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Message ID required" }, { status: 400 });
    }

    await prisma.contactMessage.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "Delete Contact Message");
  }
}
