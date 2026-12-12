import type { ThemeSettings } from "@/types/theme";
// app/layout.tsx
//
// Root layout. Sets up the HTML shell, loads the brand fonts, and injects
// server-rendered CSS variables so the theme is applied on the first paint
// (avoids a flash of unstyled content before client hydration). Store
// branding is resolved from the DB so the same build can run under any
// white-label domain.

import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "@/styles/globals.css";
import { Providers } from "./providers";
import { ClientLayoutWrapper } from "./ClientLayoutWrapper";
import { prisma } from "@/lib/prisma";
import { maskConfigForResponse } from "@/lib/secure-settings";
import { sanitizeCustomLanguages } from "@/lib/custom-languages";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const siteUrl = process.env.NEXTAUTH_URL
  ? process.env.NEXTAUTH_URL.replace(/\/$/, "")
  : "https://your-domain.vercel.app";

// Store name and description come from the DB so custom deployments
// aren't stuck with a hardcoded brand.
export async function generateMetadata(): Promise<Metadata> {
  let storeName = "Atelier";
  let storeDescription = "Curated luxury collection, bespoke tailoring, and worldwide delivery.";

  try {
    const dbSettings = await prisma.storeSetting.findUnique({
      where: { id: "store-config-default" },
    });
    if (dbSettings?.storeName) {
      storeName = dbSettings.storeName;
    }
    if (dbSettings?.footerBrandDesc) {
      storeDescription = dbSettings.footerBrandDesc;
    }
  } catch (error) {
    console.warn("Failed to load store metadata from database:", error);
  }

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: `${storeName} — Curated Luxury & Heritage`,
      template: `%s | ${storeName}`,
    },
    description: storeDescription,
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#C5A880",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Fall back to the admin-configured default language when the visitor has
  // not chosen one yet. The DB read happens inside the settings fetch below,
  // so this pre-pass only resolves the cookie-independent default.
  // Buyer-configured custom languages are first-class storefront languages:
  // cookies may select them, the admin default may point at one, and the
  // html dir follows each language's configured direction.
  const builtInLanguages = new Set(["en", "bn", "ar"]);
  const customLanguageDirs = new Map<string, "ltr" | "rtl">();
  let configuredDefaultLanguage: string | null = null;
  try {
    const langSettings = await prisma.storeSetting.findUnique({
      where: { id: "store-config-default" },
      select: { languageConfig: true },
    });
    const langConfig = langSettings?.languageConfig as {
      defaultLanguage?: string;
      customLanguages?: unknown;
    } | null;
    for (const custom of sanitizeCustomLanguages(langConfig?.customLanguages)) {
      customLanguageDirs.set(custom.code, custom.dir);
    }
    const def = langConfig?.defaultLanguage;
    if (def && (builtInLanguages.has(def) || customLanguageDirs.has(def))) {
      configuredDefaultLanguage = def;
    }
  } catch {
    // Non-fatal: keep the hardcoded default.
  }

  const initialLanguage = configuredDefaultLanguage || "en";
  const initialDir = customLanguageDirs.get(initialLanguage) === "rtl" || initialLanguage === "ar" ? "rtl" : "ltr";

  // Persisted language resolution moved to a pre-paint inline script below:
  // reading the cookie on the server forced every route into dynamic
  // rendering, which blocked full-route caching (ISR) for opt-in pages.
  // The script applies the saved language and direction before the first
  // paint, and LanguageProvider reconciles the same localStorage value after
  // hydration, so both stay in agreement.
  const languageDirMap: Record<string, string> = { en: "ltr", bn: "ltr", ar: "rtl" };
  for (const [code, dir] of customLanguageDirs) {
    languageDirMap[code] = dir;
  }

  let initialStoreSettings = null;
  let initialTheme: ThemeSettings | null = null;

  try {
    const dbSettings = await prisma.storeSetting.findUnique({
      where: { id: "store-config-default" },
    });
    if (dbSettings) {
      // Round-trip through JSON to strip Prisma Date/Decimal wrappers —
      // they don't serialize cleanly through Server Components.
      initialStoreSettings = JSON.parse(JSON.stringify(dbSettings));
      // Mask admin-managed secrets before anything reaches the client tree.
      initialStoreSettings.emailConfig = maskConfigForResponse(initialStoreSettings.emailConfig);
      initialStoreSettings.paymentConfig = maskConfigForResponse(initialStoreSettings.paymentConfig);
      initialStoreSettings.telegramConfig = maskConfigForResponse(initialStoreSettings.telegramConfig);
      if (dbSettings.themeSettings) {
        initialTheme =
          typeof dbSettings.themeSettings === "string"
            ? JSON.parse(dbSettings.themeSettings)
            : dbSettings.themeSettings;
      }
    }
  } catch (e) {
    console.error("Failed to pre-fetch store settings on server:", e);
  }

  // Fall back to the default brand palette when the DB has no theme set.
  const primaryColor = initialTheme?.primaryColor || "#C5A880";
  const secondaryColor = initialTheme?.secondaryColor || "#1F2937";
  const accentColor = initialTheme?.accentColor || "#111111";

  // Expose Supabase creds to the browser at runtime. Fall back to empty
  // strings so a missing env var doesn't throw during the layout render.
  const runtimeSupabaseUrl =
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    "";

  const runtimeSupabaseAnonKey =
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "";

  return (
    <html
      lang={initialLanguage}
      dir={initialDir}
      suppressHydrationWarning
      className={`${inter.variable} ${playfair.variable}`}
    >
      <head>
        <script
          id="runtime-env-guard"

          dangerouslySetInnerHTML={{
            __html: `
              window.__ENV = {
                SUPABASE_URL: ${JSON.stringify(runtimeSupabaseUrl)},
                SUPABASE_ANON_KEY: ${JSON.stringify(runtimeSupabaseAnonKey)}
              };
            `,
          }}
        />

        {/* Server-rendered theme so the correct palette paints before the
            client bundle loads. */}
        <style
          id="server-theme-variables"

          dangerouslySetInnerHTML={{
            __html: `
              :root {
                --primary-color: ${primaryColor} !important;
                --gold: ${primaryColor} !important;
                --secondary-color: ${secondaryColor} !important;
                --accent-color: ${accentColor} !important;
              }
              .dark {
                --primary-color: ${primaryColor} !important;
                --gold: ${primaryColor} !important;
              }
            `,
          }}
        />

        {/* Applies the persisted language and direction before the first
            paint so RTL visitors never see an LTR flash. Reads the same
            localStorage key the LanguageProvider reconciles from. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem("maison_language");
                  var map = ${JSON.stringify(languageDirMap)};
                  if (saved && map[saved]) {
                    document.documentElement.lang = saved;
                    document.documentElement.dir = map[saved];
                  }
                } catch (e) {}
              })();
            `,
          }}
        />

        {/* Re-applies any locally saved theme before hydration. Kept inline
            and synchronous so it runs before the body paints. */}
        <script

          dangerouslySetInnerHTML={{
            __html: `
              try {
                var saved = localStorage.getItem("store_theme_settings") || localStorage.getItem("maison_theme_settings");
                if (saved) {
                  var parsed = JSON.parse(saved);
                  if (parsed && parsed.primaryColor) {
                    document.documentElement.style.setProperty("--primary-color", parsed.primaryColor, "important");
                    document.documentElement.style.setProperty("--gold", parsed.primaryColor, "important");
                  }
                }
              } catch(e) {}
            `,
          }}
        />
      </head>
      <body className="font-sans antialiased">
        <Providers 
          initialStoreSettings={initialStoreSettings} 
          initialTheme={initialTheme}
          initialLanguage={initialLanguage}
        >
          <ClientLayoutWrapper>{children}</ClientLayoutWrapper>
        </Providers>
      </body>
    </html>
  );
}
