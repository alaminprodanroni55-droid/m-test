// app/api/admin/settings/test-email/route.ts
import { requireAdmin } from "@/lib/api/requireAdmin";
//
// Admin-only smoke test for the email settings saved in the admin panel.
// Sends a single branded test email through whichever delivery provider
// (Resend or SMTP) is currently configured, so buyers can verify their
// credentials without deploying anything.

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";
import { getEmailDeliveryConfig } from "@/lib/secure-settings";
import { dispatchEmail } from "@/lib/notifications";

export const dynamic = "force-dynamic";

const TestEmailSchema = z.object({
  to: z.string().email(),
});

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { to } = TestEmailSchema.parse(await request.json());
    const config = await getEmailDeliveryConfig();

    if (config.provider === "none") {
      return NextResponse.json(
        { error: "No email provider configured. Add a Resend API key or SMTP credentials first." },
        { status: 400 }
      );
    }

    const settings = await prisma.storeSetting.findUnique({
      where: { id: "store-config-default" },
      select: { storeName: true },
    });
    const storeName = settings?.storeName || "Maison";
    const fromName = config.fromName || `${storeName} Store`;

    await dispatchEmail({
      to,
      subject: `Test email from your ${storeName} admin panel`,
      html: `<div style="font-family:sans-serif;padding:24px;"><h2 style="margin:0 0 8px;">✅ Email delivery works</h2><p style="color:#475569;">Your ${config.provider === "smtp" ? "SMTP" : "Resend"} settings for ${storeName} are active. Transactional emails (order confirmations, status updates) will now arrive from this configuration.</p></div>`,
      fromName,
      fromAddress: config.fromAddress,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error, "Send Test Email");
  }
}
