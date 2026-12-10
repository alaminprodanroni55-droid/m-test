// app/api/admin/settings/test-telegram/route.ts
import { requireAdmin } from "@/lib/api/requireAdmin";
//
// Admin-only smoke test for the Telegram alert bot credentials saved in the
// admin panel, so buyers can verify their bot without a real order.

import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/error-handler";
import { getTelegramConfig } from "@/lib/secure-settings";

export const dynamic = "force-dynamic";

export async function POST() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { botToken, chatId } = await getTelegramConfig();
    if (!botToken || !chatId) {
      return NextResponse.json(
        { error: "No Telegram bot configured. Save your bot token and chat id first." },
        { status: 400 }
      );
    }

    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: "✅ Telegram alerts are live. New orders, contact messages and questions will arrive here.",
        parse_mode: "Markdown",
      }),
    });

    if (!response.ok) {
      const detail = await response.json().catch(() => null);
      const description = detail?.description || `Telegram API responded with ${response.status}`;
      return NextResponse.json(
        { error: `Telegram rejected the message: ${description}. Check the token and chat id (group bots must be added to the group).` },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, message: "✅ Test message delivered to your Telegram chat." });
  } catch (error) {
    return handleApiError(error, "Test Telegram Alert");
  }
}
