// app/api/auth/forgot-password/route.ts
// Requests a password reset email. The response is deliberately identical for
// existing and non-existing accounts so the endpoint cannot be used to probe
// which emails are registered. The reset link carries a single-use token
// whose SHA-256 hash is stored (see app/api/auth/reset-password).

import { NextResponse, type NextRequest } from "next/server";
import { createHash, randomBytes } from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { handleApiError } from "@/lib/error-handler";
import { getEmailDeliveryConfig } from "@/lib/secure-settings";
import { dispatchEmail } from "@/lib/notifications";
import { getSiteBaseUrl } from "@/lib/siteUrl";
import { getCachedStoreSettings } from "@/lib/cachedData";

const ForgotSchema = z.object({
  email: z.string().email("Invalid email address"),
});

// Reset links stay valid for 30 minutes.
const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function POST(req: NextRequest) {
  try {
    const limited = rateLimitResponse(await rateLimit(req, "passwordReset"));
    if (limited) return limited;

    const validData = ForgotSchema.parse(await req.json());
    const cleanEmail = validData.email.trim().toLowerCase();

    // Email availability is checked before the account lookup so a missing
    // email configuration produces an honest error for every address — not
    // only for the ones that exist.
    const emailConfig = await getEmailDeliveryConfig();
    if (emailConfig.provider === "none") {
      return NextResponse.json(
        { error: "Email delivery is not configured for this store. Please contact support." },
        { status: 503 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });

    if (!user || !user.passwordHash) {
      // Same success envelope as the real path: no account-enumeration signal.
      return NextResponse.json({ success: true, message: "If an account exists for this email, a reset link has been sent." });
    }

    // Remove stale tokens for this account, then mint a fresh single-use one.
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
    const token = randomBytes(32).toString("hex");
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
      },
    });

    const [baseUrl, settings] = await Promise.all([getSiteBaseUrl(), getCachedStoreSettings()]);
    const storeName = settings?.storeName || "Maison";
    const resetUrl = `${baseUrl}/account?reset=${token}`;

    try {
      await dispatchEmail({
        to: cleanEmail,
        subject: `Reset your ${storeName} password`,
        html: [
          `<p>Hello,</p>`,
          `<p>We received a request to reset the password for your ${storeName} account.</p>`,
          `<p><a href="${resetUrl}">Choose a new password</a> — this link is valid for 30 minutes and can be used once.</p>`,
          `<p>If you did not request this, you can safely ignore this email; your current password keeps working.</p>`,
          `<p style="color:#888;font-size:12px">This is an automated message from ${storeName}.</p>`,
        ].join(""),
        fromName: emailConfig.fromName || storeName,
        fromAddress: emailConfig.fromAddress,
      });
    } catch (sendError) {
      // The link never reached the inbox — say so instead of a false success.
      console.error("[ForgotPassword] Failed to dispatch reset email:", sendError);
      return NextResponse.json(
        { error: "We could not send the reset email right now. Please try again shortly." },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true, message: "If an account exists for this email, a reset link has been sent." });
  } catch (err: unknown) {
    return handleApiError(err, "Forgot Password");
  }
}
