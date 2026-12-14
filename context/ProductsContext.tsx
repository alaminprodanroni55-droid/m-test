// context/ProductsContext.tsx
// Provides a centralized data store for products, size charts, shipping zones,
// coupons, and store settings. It initializes from server props when available,
// falls back to localStorage cache, and syncs with live API endpoints.
// All CRUD operations are optimistically updated locally and then persisted.

"use client";

import type { ReactNode } from "react";
import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import type { Product, SizeChartTemplate, StoreSettings, ShippingZone } from "@/types/ecommerce";
import { PRODUCTS_DATA } from "@/lib/data";
import { DEMO_SHIPPING_ZONES, DEMO_CRAFTSMANSHIP } from "@/lib/demoData";

export type { ShippingZone, StoreSettings } from "@/types/ecommerce";

export interface Coupon {
  id: string;
  code: string;
  discountType: "percentage" | "flat";
  value: number;
  minSubtotal: number;
}

interface ProductsContextType {
  products: Product[];
  catalogReady: boolean;
  seedCatalog: (items: Product[]) => void;
  addProduct: (newProduct: Omit<Product, "id" | "rating" | "reviewsCount">) => Promise<{ success: boolean; error?: string; product?: Product }>;
  updateProduct: (id: number, updatedProduct: Partial<Product>) => Promise<{ success: boolean; error?: string }>;
  updateProductPrice: (id: number, adjustment: number) => void;
  patchProductTranslations: (id: number, language: string, values: Record<string, string>) => void;
  deleteProduct: (id: number) => void;

  sizeCharts: SizeChartTemplate[];
  addSizeChart: (newChart: Omit<SizeChartTemplate, "id">) => Promise<boolean>;
  updateSizeChart: (id: string, updatedChart: Partial<SizeChartTemplate>) => Promise<boolean>;
  deleteSizeChart: (id: string) => Promise<boolean>;
  patchSizeChartTranslations: (id: string, translations: Record<string, unknown>) => void;

  shippingZones: ShippingZone[];
  addShippingZone: (zone: Omit<ShippingZone, "id">) => Promise<boolean>;
  updateShippingZone: (id: string, updatedZone: Partial<ShippingZone>) => Promise<boolean>;
  deleteShippingZone: (id: string) => Promise<boolean>;

  coupons: Coupon[];
  addCoupon: (coupon: Omit<Coupon, "id">) => Promise<boolean>;
  updateCoupon: (id: string, updatedCoupon: Partial<Coupon>) => Promise<boolean>;
  deleteCoupon: (id: string) => Promise<boolean>;

  storeSettings: StoreSettings;
}

const ProductsContext = createContext<ProductsContextType | undefined>(undefined);

// Default store settings with an initial navigation configuration.
const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: "Maison",
  storeLogoUrl: "",
  storeLogoDarkUrl: "",
  headerNavConfig: JSON.stringify([
    { label: "Our Story", href: "/about", openInNewTab: false },
    { label: "Journal", href: "/blog", openInNewTab: false },
    { label: "Contact Us", href: "/contact", openInNewTab: false },
    { label: "FAQs & Care", href: "/faq", openInNewTab: false },
  ]),
  supportEmail: "hello@maison.com",
  contactPhone: "+1 (555) 019-2834",
  storeAddress: "123 Luxury Ave, New York, NY 10001",
  currencySymbol: "$",
  facebookUrl: "https://facebook.com",
  instagramUrl: "https://instagram.com",
  twitterUrl: "https://twitter.com",
  footerBrandDesc: "Established on the philosophy of patience and precision. Crafting timeless heritage goods intended to last generations.",
  footerCopyrightText: "reserves. All rights protected.",
  bankName: "Maison Commercial Bank PLC",
  bankAccName: "Maison Luxury Holdings Ltd",
  bankAccNumber: "XXXX-XXXX-XXXX-0000",
  bankRoutingSwift: "SWIFTXXXX (Routing: 000000000)",
  bankInstructions: "Please initiate wire transfer to the account above and upload the deposit slip below.",
  craftsmanshipVideoSrc: DEMO_CRAFTSMANSHIP.videoSrc,
  craftsmanshipPosterSrc: DEMO_CRAFTSMANSHIP.posterSrc,
  craftsmanshipTitle: DEMO_CRAFTSMANSHIP.title,
  craftsmanshipSubtitle: DEMO_CRAFTSMANSHIP.subtitle,
  craftsmanshipCtaText: DEMO_CRAFTSMANSHIP.ctaText,
  craftsmanshipCtaLink: DEMO_CRAFTSMANSHIP.ctaLink,
};

interface ProductsProviderProps {
  children: ReactNode;
  initialStoreSettings?: StoreSettings | null;
}

export function ProductsProvider({ children, initialStoreSettings }: ProductsProviderProps) {
  const [products, setProducts] = useState<Product[]>([]);
  // False until the first catalog fetch settles (live data or honest fallback),
  // so consumers can tell "still loading" from "intentionally empty".
  const [catalogReady, setCatalogReady] = useState<boolean>(false);
  const [sizeCharts, setSizeCharts] = useState<SizeChartTemplate[]>([]);
  const [shippingZones, setShippingZones] = useState<ShippingZone[]>(DEMO_SHIPPING_ZONES);
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  // Instantly initializes store settings from props, cache, or defaults.
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => {
    if (initialStoreSettings && initialStoreSettings.storeName) {
      return initialStoreSettings;
    }
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("maison_cached_settings");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (parsed && parsed.storeName) return parsed;
        } catch (_e) {}
      }
    }
    return DEFAULT_STORE_SETTINGS;
  });

  // Syncs store settings when initial props change and caches them.
  useEffect(() => {
    if (initialStoreSettings && initialStoreSettings.storeName) {
      setStoreSettings(initialStoreSettings);
      if (typeof window !== "undefined") {
        localStorage.setItem("maison_cached_settings", JSON.stringify(initialStoreSettings));
      }
    }
  }, [initialStoreSettings]);

  // Fetches live data on mount. The primary path is a single aggregated
  // request to /api/bootstrap (one round trip instead of five); if that
  // request fails, the legacy per-resource endpoints are used as a fallback.
  useEffect(() => {
    const fetchLiveProducts = async () => {
      try {
        const response = await fetch("/api/products");
        if (response.ok) {
          const data = await response.json();
          setProducts(data);
        } else {
          setProducts(PRODUCTS_DATA);
        }
      } catch (_e) {
        setProducts(PRODUCTS_DATA);
      } finally {
        setCatalogReady(true);
      }
    };

    const fetchLiveSettings = async () => {
      try {
        const response = await fetch("/api/settings");
        if (response.ok) {
          const data = await response.json();
          if (data && data.storeName) {
            setStoreSettings(data);
            if (typeof window !== "undefined") {
              localStorage.setItem("maison_cached_settings", JSON.stringify(data));
            }
          }
        }
      } catch (e) {
        console.error(e);
      }
    };

    const fetchLiveShippingZones = async () => {
     try {
      const response = await fetch("/api/shipping-zones");
      if (response.ok) {
        const data = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        setShippingZones(data);
      } else {
        setShippingZones(DEMO_SHIPPING_ZONES);
        }
      } else {
      setShippingZones(DEMO_SHIPPING_ZONES);
        }
      } catch (_e) {
    setShippingZones(DEMO_SHIPPING_ZONES);
      }
    };

    const fetchLiveCoupons = async () => {
      try {
        const response = await fetch("/api/coupons");
        if (response.ok) {
          const data = await response.json();
          setCoupons(data);
        }
      } catch (e) {
        console.error(e);
      }
    };

    const fetchLiveSizeCharts = async () => {
      try {
        const response = await fetch("/api/size-charts");
        if (response.ok) {
          const data = await response.json();
          setSizeCharts(data);
        }
      } catch (e) {
        console.error(e);
      }
    };

    // Applies the aggregated bootstrap payload with the same per-resource
    // fallback semantics as the legacy endpoints. Each field is validated so
    // a partial or malformed payload degrades independently.
    const applyBootstrap = (data: unknown) => {
      const payload = (data ?? {}) as Record<string, unknown>;

      if (Array.isArray(payload.products)) {
        setProducts(payload.products as Product[]);
      } else {
        setProducts(PRODUCTS_DATA);
      }
      setCatalogReady(true);

      const liveSettings = payload.storeSettings as StoreSettings | null | undefined;
      if (liveSettings && typeof liveSettings === "object" && liveSettings.storeName) {
        setStoreSettings(liveSettings);
        if (typeof window !== "undefined") {
          localStorage.setItem("maison_cached_settings", JSON.stringify(liveSettings));
        }
      }

      if (Array.isArray(payload.shippingZones) && payload.shippingZones.length > 0) {
        setShippingZones(payload.shippingZones as ShippingZone[]);
      } else {
        setShippingZones(DEMO_SHIPPING_ZONES);
      }

      if (Array.isArray(payload.coupons)) {
        setCoupons(payload.coupons as Coupon[]);
      }

      if (Array.isArray(payload.sizeCharts)) {
        setSizeCharts(payload.sizeCharts as SizeChartTemplate[]);
      }
    };

    const fetchBootstrap = async () => {
      try {
        const response = await fetch("/api/bootstrap");
        if (!response.ok) {
          throw new Error(`Bootstrap request failed: ${response.status}`);
        }
        applyBootstrap(await response.json());
      } catch (_e) {
        void fetchLiveSettings();
        void fetchLiveProducts();
        void fetchLiveShippingZones();
        void fetchLiveCoupons();
        void fetchLiveSizeCharts();
      }
    };

    void fetchBootstrap();
  }, []);

  // Hydrates the catalog from server-rendered props so context consumers
  // (search, cart, context-driven sections) render real content immediately —
  // no skeleton and no extra request on pages that already SSR their data.
  const seedCatalog = useCallback((items: Product[]) => {
    if (!Array.isArray(items) || items.length === 0) return;
    setProducts(items);
    setCatalogReady(true);
  }, []);

  // Product CRUD operations with optimistic local updates and API calls.
  const addProduct = useCallback(async (newProduct: Omit<Product, "id" | "rating" | "reviewsCount">): Promise<{ success: boolean; error?: string; product?: Product }> => {
    try {
      const response = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProduct),
      });

      const data = await response.json();

      if (response.ok) {
        setProducts((prev) => [data, ...prev]);
        return { success: true, product: data as Product };
      } else {
        return { success: false, error: data.error || "Failed to create product." };
      }
    } catch (e) {
      console.error("Add product network error:", e);
      return { success: false, error: (e instanceof Error ? e.message : "") || "Connection error." };
    }
  }, []);

  const updateProductPrice = useCallback(async (id: number, adjustment: number) => {
    const target = products.find((p) => p.id === id);
    if (!target) return;
    const newPrice = Math.max(10, target.price + adjustment);

    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, price: newPrice } : p)));

    try {
      await fetch("/api/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, price: newPrice }),
      });
    } catch (e) {
      console.error("Failed to update product price in DB:", e);
    }
  }, [products]);

  const updateProduct = useCallback(async (id: number, updatedProduct: Partial<Product>): Promise<{ success: boolean; error?: string }> => {
    const previous = products.find((p) => p.id === id);
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...updatedProduct } : p)));

    try {
      const res = await fetch("/api/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...updatedProduct }),
      });

      if (res.ok) {
        const data = await res.json();
        setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...data } : p)));
        return { success: true };
      }

      const data = await res.json().catch(() => ({}));
      if (previous) setProducts((prev) => prev.map((p) => (p.id === id ? previous : p)));
      return { success: false, error: data.error || `Failed to update product (HTTP ${res.status}).` };
    } catch (e) {
      console.error("Failed to update product in DB:", e);
      if (previous) setProducts((prev) => prev.map((p) => (p.id === id ? previous : p)));
      return { success: false, error: (e instanceof Error ? e.message : "") || "Connection error." };
    }
  }, [products]);

  // Local-only merge of saved translation overrides into the catalog so the
  // admin edit modal rebuilds its translation drafts from what was just
  // saved, without waiting for the next full refetch. Mirrors the
  // replace-one-language semantics of PUT /api/admin/translations.
  const patchProductTranslations = useCallback((id: number, language: string, values: Record<string, string>) => {
    setProducts((prev) => prev.map((p) => {
      if (p.id !== id) return p;
      const raw = p.translations;
      const stored = (() => {
        if (!raw) return {};
        if (typeof raw === "string") {
          try { return JSON.parse(raw) as Record<string, Record<string, string>>; } catch { return {}; }
        }
        return raw as Record<string, Record<string, string>>;
      })();
      return { ...p, translations: { ...stored, [language]: values } };
    }));
  }, []);

  const deleteProduct = useCallback(async (id: number) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));

    try {
      await fetch(`/api/products?id=${id}`, { method: "DELETE" });
    } catch (e) {
      console.error("Failed to delete product from DB:", e);
    }
  }, []);

  // Size chart CRUD operations.
  const addSizeChart = useCallback(async (newChart: Omit<SizeChartTemplate, "id">): Promise<boolean> => {
    try {
      const response = await fetch("/api/size-charts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newChart),
      });
      if (response.ok) {
        const data = await response.json();
        setSizeCharts((prev) => [...prev, data]);
        return true;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  }, []);

  const updateSizeChart = useCallback(async (id: string, updatedChart: Partial<SizeChartTemplate>): Promise<boolean> => {
    try {
      const response = await fetch("/api/size-charts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...updatedChart }),
      });
      if (response.ok) {
        const data = await response.json();
        setSizeCharts((prev) => prev.map((c) => (c.id === id ? data : c)));
        return true;
      }
      return false;
    } catch (e) {
      console.error("Failed to update size chart:", e);
      return false;
    }
  }, []);

  const deleteSizeChart = useCallback(async (id: string): Promise<boolean> => {
    try {
      const response = await fetch(`/api/size-charts?id=${id}`, { method: "DELETE" });
      if (response.ok) {
        setSizeCharts((prev) => prev.filter((chart) => chart.id !== id));
        return true;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  }, []);

  // Merges saved per-language translations into the local size chart list
  // after a successful translations save, without a refetch.
  const patchSizeChartTranslations = useCallback((id: string, translations: Record<string, unknown>) => {
    setSizeCharts((prev) => prev.map((c) => (c.id === id ? { ...c, translations } : c)));
  }, []);

  // Shipping zone CRUD operations.
  const addShippingZone = useCallback(async (zone: Omit<ShippingZone, "id">): Promise<boolean> => {
    try {
      const response = await fetch("/api/shipping-zones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(zone),
      });
      if (response.ok) {
        const data = await response.json();
        setShippingZones((prev) => [...prev, data]);
        return true;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  }, []);

  const updateShippingZone = useCallback(async (id: string, updatedZone: Partial<ShippingZone>): Promise<boolean> => {
    try {
      const response = await fetch("/api/shipping-zones", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...updatedZone }),
      });
      if (response.ok) {
        const data = await response.json();
        setShippingZones((prev) => prev.map((z) => (z.id === id ? data : z)));
        return true;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  }, []);

  const deleteShippingZone = useCallback(async (id: string): Promise<boolean> => {
    if (id === "zone-default") return false;
    try {
      const response = await fetch(`/api/shipping-zones?id=${id}`, { method: "DELETE" });
      if (response.ok) {
        setShippingZones((prev) => prev.filter((z) => z.id !== id));
        return true;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  }, []);

  // Coupon CRUD operations.
  const addCoupon = useCallback(async (coupon: Omit<Coupon, "id">): Promise<boolean> => {
    try {
      const response = await fetch("/api/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(coupon),
      });
      if (response.ok) {
        const data = await response.json();
        setCoupons((prev) => [data, ...prev]);
        return true;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  }, []);

  const updateCoupon = useCallback(async (id: string, updatedCoupon: Partial<Coupon>): Promise<boolean> => {
    try {
      const response = await fetch("/api/coupons", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...updatedCoupon }),
      });
      if (response.ok) {
        const data = await response.json();
        setCoupons((prev) => prev.map((c) => (c.id === id ? data : c)));
        return true;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  }, []);

  const deleteCoupon = useCallback(async (id: string): Promise<boolean> => {
    try {
      const response = await fetch(`/api/coupons?id=${id}`, { method: "DELETE" });
      if (response.ok) {
        setCoupons((prev) => prev.filter((c) => c.id !== id));
        return true;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  }, []);

  const productsValue = useMemo(
    () => ({
      products, catalogReady, seedCatalog, addProduct, updateProduct, updateProductPrice, deleteProduct, patchProductTranslations,
      sizeCharts, addSizeChart, updateSizeChart, deleteSizeChart, patchSizeChartTranslations,
      shippingZones, addShippingZone, updateShippingZone, deleteShippingZone,
      coupons, addCoupon, updateCoupon, deleteCoupon,
      storeSettings
    }),
    [products, catalogReady, seedCatalog, sizeCharts, shippingZones, coupons, storeSettings, addProduct, updateProduct, updateProductPrice, deleteProduct, patchProductTranslations, addSizeChart, updateSizeChart, deleteSizeChart, patchSizeChartTranslations, addShippingZone, updateShippingZone, deleteShippingZone, addCoupon, updateCoupon, deleteCoupon]
  );

  return (
    <ProductsContext.Provider value={productsValue}>
      {children}
    </ProductsContext.Provider>
  );
}

export function useProducts() {
  const context = useContext(ProductsContext);
  if (!context) {
    throw new Error("useProducts must be used within a ProductsProvider");
  }
  return context;
}

// Non-throwing variant for providers that must work both inside and outside
// a ProductsProvider (e.g. LanguageProvider in isolated test mounts).
// Returns null when no provider is mounted.
export function useOptionalStoreSettings() {
  return useContext(ProductsContext)?.storeSettings ?? null;
}

// Non-throwing full-context accessor for components that only need optional
// catalog mutations (e.g. syncing saved translations) and must also render
// outside a ProductsProvider.
export function useOptionalProducts() {
  return useContext(ProductsContext);
}
