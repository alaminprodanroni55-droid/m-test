// app/providers.tsx
//
// Wraps the app in every context provider. Nesting order matters:
// session and theme are outermost so every consumer below can read them,
// then feedback and language, then the app-specific theme and products
// contexts, with cart innermost.

"use client";

import React from "react";
import { ThemeProvider as NextThemeProvider } from "next-themes";
import { ThemeProvider as CustomThemeProvider } from "@/context/ThemeContext";
import { CartProvider } from "@/context/CartContext";
import { FeedbackProvider } from "@/context/FeedbackContext";
import { ProductsProvider } from "@/context/ProductsContext";
import type { LanguageCode } from "@/context/LanguageContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { SessionProvider } from "next-auth/react";
import type { StoreSettings } from "@/types/ecommerce";
import type { ThemeSettings } from "@/types/theme";

export function Providers({ 
  children,
  initialStoreSettings,
  initialTheme,
  initialLanguage = "en",
}: { 
  children: React.ReactNode;
  initialStoreSettings?: StoreSettings | null;
  initialTheme?: ThemeSettings | null;
  initialLanguage?: LanguageCode;
}) {
  return (
    <SessionProvider>
      <NextThemeProvider 
        attribute="class" 
        defaultTheme="system" 
        enableSystem={true}
        storageKey="maison_theme_mode"
      >
        <FeedbackProvider>
          {/* Store settings sit above language so the language registry can
              read the admin-managed custom languages live. */}
          <ProductsProvider initialStoreSettings={initialStoreSettings}>
            <CustomThemeProvider initialTheme={initialTheme}>
              {/* Language is passed from the server (via cookie) so the first
                  render already has translations — no client-side swap. */}
              <LanguageProvider initialLanguage={initialLanguage}>
                <CartProvider>{children}</CartProvider>
              </LanguageProvider>
            </CustomThemeProvider>
          </ProductsProvider>
        </FeedbackProvider>
      </NextThemeProvider>
    </SessionProvider>
  );
}
