// __tests__/unit/languageContext.test.tsx
// Verifies the LanguageProvider dictionary loading strategy: English is
// available synchronously for SSR, while Bengali and Arabic are fetched
// on demand and cached, with English serving as the interim fallback.

import { renderHook, act, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { LanguageProvider, useTranslation } from "@/context/LanguageContext";
import { ProductsProvider } from "@/context/ProductsContext";
import type { StoreSettings } from "@/types/ecommerce";

function wrapper({ children }: { children: ReactNode }) {
  return <LanguageProvider>{children}</LanguageProvider>;
}

describe("LanguageProvider dictionary loading", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("resolves strings from the synchronous English dictionary without any fetch", () => {
    const { result } = renderHook(() => useTranslation(), { wrapper });

    expect(result.current.language).toBe("en");
    expect(result.current.t("checkout.empty.title")).toBe("Your Shopping Bag is Empty");
    expect(result.current.t("nonexistent.path", "Fallback text")).toBe("Fallback text");
  });

  it("switches to Bengali on demand and keeps English as interim fallback", async () => {
    const { result } = renderHook(() => useTranslation(), { wrapper });

    await act(async () => {
      result.current.setLanguage("bn");
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(result.current.language).toBe("bn");

    await waitFor(() => {
      expect(result.current.t("checkout.empty.title")).toBe("আপনার শপিং ব্যাগ খালি");
    });
  });

  it("persists the chosen language to localStorage", async () => {
    const { result } = renderHook(() => useTranslation(), { wrapper });

    await act(async () => {
      result.current.setLanguage("ar");
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(localStorage.getItem("maison_language")).toBe("ar");
    expect(result.current.dir).toBe("rtl");
  });

  it("falls back to English strings for a custom language without crashing", async () => {
    const { result } = renderHook(() => useTranslation(), { wrapper });

    await act(async () => {
      result.current.setLanguage("es");
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(result.current.language).toBe("es");
    expect(localStorage.getItem("maison_language")).toBe("es");
    expect(result.current.dir).toBe("ltr");
    expect(result.current.t("checkout.empty.title")).toBe("Your Shopping Bag is Empty");
  });

  it("loads the persisted dictionary on reload when the server-served language already matches localStorage", async () => {
    localStorage.setItem("maison_language", "bn");

    // Reload scenario: the cookie already says "bn", so the server renders
    // the provider with initialLanguage="bn" and localStorage agrees. The
    // reconcile effect skips (saved === language), but the Bengali
    // dictionary must still load — otherwise every `t` call falls back to
    // English while the picker keeps showing Bangla.
    const reloadWrapper = ({ children }: { children: ReactNode }) => (
      <LanguageProvider initialLanguage="bn">{children}</LanguageProvider>
    );

    const { result } = renderHook(() => useTranslation(), { wrapper: reloadWrapper });

    expect(result.current.language).toBe("bn");

    await waitFor(() => {
      expect(result.current.t("checkout.empty.title")).toBe("আপনার শপিং ব্যাগ খালি");
    });
  });

  it("reconciles a persisted custom language on mount via the English fallback", async () => {
    localStorage.setItem("maison_language", "es");

    // Custom languages arrive through the admin-managed store settings, so
    // the provider must be mounted inside a ProductsProvider that carries
    // them for the registry to accept "es".
    const settingsWrapper = ({ children }: { children: ReactNode }) => (
      <ProductsProvider
        initialStoreSettings={
          {
            storeName: "Maison",
            languageConfig: {
              customLanguages: [{ code: "es", label: "Español", flag: "🇪🇸", dir: "ltr" }],
            },
          } as unknown as StoreSettings
        }
      >
        <LanguageProvider>{children}</LanguageProvider>
      </ProductsProvider>
    );

    const { result } = renderHook(() => useTranslation(), { wrapper: settingsWrapper });

    await waitFor(() => {
      expect(result.current.language).toBe("es");
    });
    expect(result.current.dir).toBe("ltr");
    expect(result.current.t("checkout.empty.title")).toBe("Your Shopping Bag is Empty");
  });
});
