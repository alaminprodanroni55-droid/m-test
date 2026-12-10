// app/api/auth/reset-password/route.ts
// Consumes a single-use reset token and sets a new password. The token is
// verified by its SHA-256 hash, rejected once used or expired, and marked
// used so it can never be replayed.

import { NextResponse, type NextRequest } from "next/server";
import { createHash } from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { handleApiError } from "@/lib/error-handler";
import { hashPassword } from "@/lib/password";

const ResetSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/, "Invalid reset token"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function POST(req: NextRequest) {
  try {
    const limited = rateLimitResponse(await rateLimit(req, "login"));
    if (limited) return limited;

    const validData = ResetSchema.parse(await req.json());

    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashToken(validData.token) },
    });

    if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
      return NextResponse.json(
        { error: "This reset link is invalid or has expired. Please request a new one." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { id: record.userId } });
    if (!user) {
      return NextResponse.json(
        { error: "This reset link is invalid or has expired. Please request a new one." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(validData.password);

    // Mark the token used, swap the hash, and bump the session version — the
    // version bump invalidates every session issued before this password was
    // set (a replayed token can also never overwrite a concurrent change).
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash, sessionVersion: { increment: 1 } },
      }),
      prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    ]);

    // Housekeeping: clear every other live token for this account.
    await prisma.passwordResetToken.deleteMany({
      where: { userId: user.id, id: { not: record.id } },
    });

    return NextResponse.json({ success: true, message: "Password updated successfully. You can now log in." });
  } catch (err: unknown) {
    return handleApiError(err, "Reset Password");
  }
}
