// app/api/settings/route.ts
// This API endpoint provides public store settings used by the frontend
// for rendering the store's branding, contact information, social links,
// and social proof toast configuration. It fetches the settings from the
// database and returns them as JSON. If no settings exist, it creates a
// default record with sensible fallback values.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/error-handler";
import type { StoreSettings } from "@/types/ecommerce";

export const dynamic = "force-dynamic";
const DEFAULT_ID = "store-config-default";

// GET handler: retrieves public store settings from the database.
// If no settings record is found, it creates one with default values
// and returns the newly created settings.
export async function GET() {
  try {
    let settings = await prisma.storeSetting.findUnique({
      where: { id: DEFAULT_ID },
    });

    // If settings do not exist, create a default record to ensure
    // the frontend always has a valid configuration.
    if (!settings) {
      settings = await prisma.storeSetting.create({
        data: {
          id: DEFAULT_ID,
          storeName: "Maison",
          supportEmail: "hello@maison.com",
          contactPhone: "+1 (555) 019-2834",
          storeAddress: "123 Luxury Ave, New York, NY 10001",
          currencySymbol: "$",
          facebookUrl: "https://facebook.com",
          instagramUrl: "https://instagram.com",
          twitterUrl: "https://twitter.com",
          enableSocialToast: true,
          socialToastMode: "real",
          socialToastInterval: 15,
          socialToastNames: "Rahat, Tanvir, Sofia, James, Sarah, Amina",
          socialToastCities: "Dhaka, Chittagong, New York, London, Sylhet",
        },
      });
    }

    // The public payload must never include admin-managed integration
    // credentials. emailConfig/paymentConfig hold encrypted API keys and
    // are stripped here; languageConfig is non-secret and stays so the
    // storefront can honour enabled/default language settings.
    const { emailConfig: _emailConfig, paymentConfig: _paymentConfig, telegramConfig: _telegramConfig, ...publicSettings } =
      settings as unknown as StoreSettings & Record<string, unknown>;

    return NextResponse.json(publicSettings);
  } catch (error) {
    return handleApiError(error, "Fetch Public Settings");
  }
}
