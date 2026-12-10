// app/api/admin/settings/test-google/route.ts
import { requireAdmin } from "@/lib/api/requireAdmin";
//
// Admin-only smoke test for the Google OAuth credentials saved in the admin
// panel. Probes Google's token endpoint with the resolved client id/secret:
// Google answers "invalid_client" (HTTP 401) when the pair is wrong, and any
// other error (e.g. "invalid_grant" for the dummy code) proves the client
// credentials themselves were accepted.

import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/error-handler";
import { getGoogleAuthConfig } from "@/lib/secure-settings";

export const dynamic = "force-dynamic";

export async function POST() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const config = await getGoogleAuthConfig();
    if (!config.configured) {
      return NextResponse.json(
        { error: "No Google OAuth credentials configured. Save your Client ID and Client Secret first." },
        { status: 400 }
      );
    }

    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code: "maison-connectivity-probe",
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: "https://maison.local/probe",
        grant_type: "authorization_code",
      }),
    });

    const payload = (await response.json().catch(() => ({}))) as { error?: string };

    if (response.status === 401 || payload.error === "invalid_client") {
      return NextResponse.json(
        { error: "❌ Google rejected the Client ID / Client Secret pair. Double-check both values." },
        { status: 400 }
      );
    }

    const source = config.source === "database" ? "admin panel" : "environment";
    return NextResponse.json({
      ok: true,
      message: `✅ Google OAuth credentials accepted (${source}). Sign-in uses them immediately.`,
    });
  } catch (error) {
    return handleApiError(error, "Test Google OAuth Connection");
  }
}
