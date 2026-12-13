"use client";

import type React from "react";
import { useMemo, useState } from "react";

import { useProductFormStore } from "@/stores/useProductFormStore";
import { useProducts } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";
import { isValidLatitude, isValidLongitude } from "@/lib/sourcing";

import type {
  Product,
  StoreOutlet
} from "@/types/ecommerce";
import type { ProductFormState } from "@/stores/useProductFormStore";

export function useAdminProductWorkspace({ productForm, outletsList }: { productForm: ProductFormState; outletsList: StoreOutlet[] }) {

  const { products, addProduct, updateProduct, deleteProduct, updateProductPrice, patchProductTranslations } = useProducts();
  const { showToast } = useFeedback();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Distinct categories pulled from the catalog for the product form dropdown.
  const existingCategories = useMemo(() => {
    return Array.from(new Set(products.map(p => p.category)));
  }, [products]);

  const handleEditClick = (p: Product) => {
    productForm.loadProductForEdit(p);
    setIsAddModalOpen(true);
  };

  const handleAddNewProductClick = () => {
    productForm.resetForm();
    setIsAddModalOpen(true);
  };

  // Validates the product form store, then either updates an existing product
  // or creates a new one. All fields mirror the Prisma Product shape.
  const handleCreateProduct = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const state = useProductFormStore.getState();

    if (!state.newTitle || !state.variants[0]?.image) {
      showToast("Please provide product title and first variant image URL.", "error");
      return;
    }

    // Numeric sanity: a typo must not silently zero a price or stock, and
    // negative or inverted price pairs would corrupt catalog math downstream.
    const basePrice = Number(state.newPrice);
    if (!Number.isFinite(basePrice) || basePrice <= 0) {
      showToast("Base price must be a positive number.", "error");
      return;
    }
    if (state.newOldPrice !== undefined && state.newOldPrice !== null && String(state.newOldPrice) !== "" && Number(state.newOldPrice) <= basePrice) {
      showToast("Old price must be higher than the selling price.", "error");
      return;
    }
    for (const [i, v] of state.variants.entries()) {
      if (!v.color?.trim()) {
        showToast(`Variant ${i + 1} needs a color / finish name.`, "error");
        return;
      }
      if (v.price !== "" && v.price !== undefined && v.price !== null && Number(v.price) < 0) {
        showToast(`Variant ${i + 1} price cannot be negative.`, "error");
        return;
      }
      if (v.stock !== "" && v.stock !== undefined && v.stock !== null && Number(v.stock) < 0) {
        showToast(`Variant ${i + 1} stock cannot be negative.`, "error");
        return;
      }
      if (v.oldPrice && Number(v.oldPrice) < 0) {
        showToast(`Variant ${i + 1} old price cannot be negative.`, "error");
        return;
      }
    }

    // The SKU combo matrix drives real price and inventory on the PDP, so
    // every generated row must carry usable values before it can be saved.
    if (state.skuMatrix.length > 0) {
      for (const [i, sku] of state.skuMatrix.entries()) {
        if (!Number.isFinite(Number(sku.price)) || Number(sku.price) <= 0) {
          showToast(`SKU combo ${i + 1} (${sku.skuCode}) needs a price above 0.`, "error");
          return;
        }
        if (sku.oldPrice !== undefined && sku.oldPrice !== null && Number(sku.oldPrice) < 0) {
          showToast(`SKU combo ${i + 1} (${sku.skuCode}) old price cannot be negative.`, "error");
          return;
        }
        if (sku.oldPrice && Number(sku.oldPrice) <= Number(sku.price)) {
          showToast(`SKU combo ${i + 1} (${sku.skuCode}) old price must be higher than its selling price.`, "error");
          return;
        }
        if (!Number.isInteger(Number(sku.stock)) || Number(sku.stock) < 0) {
          showToast(`SKU combo ${i + 1} (${sku.skuCode}) needs a whole-number stock of 0 or more.`, "error");
          return;
        }
      }
    }

    if (state.bundleEnabled && (state.duoDiscount < 0 || state.duoDiscount > 100 || state.trioDiscount < 0 || state.trioDiscount > 100)) {
      showToast("Bundle discounts must be between 0 and 100 percent.", "error");
      return;
    }

    // The Complete-the-Look percent feeds PDP pricing directly, so an invalid
    // value must be blocked at save time just like the bundle discounts.
    if (state.mamEnabled) {
      const mamDiscount = Number(state.mamDiscount);
      if (!Number.isFinite(mamDiscount) || mamDiscount < 0 || mamDiscount > 100) {
        showToast("Complete-the-Look discount must be between 0 and 100 percent.", "error");
        return;
      }
    }

    // External asset URLs must be real URLs — an invalid one breaks the
    // viewer silently on the storefront.
    const looksLikeUrl = (u: string) => /^https?:\/\//i.test(u) || u.startsWith("/");
    const externalUrls: Array<[string, string]> = [
      ["AR model (GLTF)", state.arGltfUrlInput],
      ["AR model (USDZ)", state.arUsdzUrlInput],
    ];
    for (const [label, url] of externalUrls) {
      if (url && url.trim() && !looksLikeUrl(url.trim())) {
        showToast(`${label} must be a valid http(s) URL.`, "error");
        return;
      }
    }
    const frameUrls = state.threeSixtyInput ? state.threeSixtyInput.split(",").map((s) => s.trim()).filter(Boolean) : [];
    if (frameUrls.some((u) => !looksLikeUrl(u))) {
      showToast("360° frame URLs must be valid http(s) URLs.", "error");
      return;
    }

    // A 360° toggle without usable frames would ship a viewer that cannot
    // spin — block the save and tell the admin exactly what is missing.
    const threeSixtyFrameCount = state.threeSixtyInput
      ? state.threeSixtyInput.split(",").map((s) => s.trim()).filter(Boolean).length
      : 0;
    if (state.threeSixtyEnabled && threeSixtyFrameCount < 2) {
      showToast("360° View is enabled but needs at least 2 image frames. Upload frames or disable the toggle.", "error");
      return;
    }

    // An enabled passport without provenance details would render an empty
    // certificate — block the save the same way.
    const hasPassportDetails = Boolean(
      state.passportMfgDate.trim() ||
      state.passportFactory.trim() ||
      state.passportArtisan.trim() ||
      state.passportCertCode.trim()
    );
    if (state.passportEnabled && !hasPassportDetails) {
      showToast("Digital Passport is enabled but needs at least one provenance detail (date, atelier, artisan or certification code). Add details or disable the toggle.", "error");
      return;
    }

    // A sourcing map that is switched on must carry complete, plottable
    // stages — incomplete stages would render placeholder text on the PDP.
    if (state.sourcingEnabled) {
      for (const [i, stage] of state.sourcingStagesInput.entries()) {
        if (!stage.phase?.trim() || !stage.location?.trim()) {
          showToast(`Sourcing stage ${i + 1} needs both a phase name and a location.`, "error");
          return;
        }
        if (!isValidLatitude(stage.lat) || !isValidLongitude(stage.lng)) {
          showToast(`Sourcing stage ${i + 1} needs valid GPS coordinates (lat −90…90, lng −180…180).`, "error");
          return;
        }
      }
    }

    const finalAttributes = state.formAttributes
      .map((attr) => ({
        name: attr.name,
        values: attr.valuesString.split(",").map((s) => s.trim()).filter(Boolean),
      }))
      .filter((attr) => attr.name && attr.values.length > 0);

    // Legacy `sizes` column kept for backwards compatibility with older rows.
    const legacySizes = finalAttributes[0] ? finalAttributes[0].values : undefined;

    const combinedTabs = [
      { title: "Masterpiece Specs", content: "rich_blocks_placeholder" },
      ...state.productTabs.filter((t) => t.title && t.content).map((t) => ({ title: t.title, content: t.content })),
    ];

    const productPayload = {
      // Sourcing config is stored as a JSON string to match the Prisma column type.
      sourcingConfig: JSON.stringify({
        enabled: state.sourcingEnabled,
        stages: state.sourcingStagesInput,
      }),
      title: state.newTitle,
      sku: state.newSku || `MS-${Date.now().toString(36).toUpperCase().slice(-5)}${Math.random().toString(36).substring(2, 5).toUpperCase()}`,
      details: state.newDetails.trim() || null,
      category: state.newCategory,
      price: Number(state.newPrice) || 0,
      oldPrice: state.newOldPrice ?? null,
      soldLast24h: state.soldLast24h,
      image: state.variants[0]?.image || "",
      variants: state.variants.map((v) => ({
        color: v.color,
        image: v.image,
        images: v.images && Array.isArray(v.images) && v.images.length > 0 ? v.images : (v.image ? [v.image] : []),
        zoomImage: v.zoomImage ? String(v.zoomImage) : null,
        zoomMap: v.zoomMap || undefined,
        price: v.price !== "" && v.price !== undefined && v.price !== null ? Number(v.price) : (Number(state.newPrice) || 0),
        oldPrice: v.oldPrice ? Number(v.oldPrice) : undefined,
        stock: v.stock !== "" && v.stock !== undefined && v.stock !== null ? Number(v.stock) : 0,
      })),
      sizes: legacySizes ?? null,
      attributes: finalAttributes,
      skus: state.skuMatrix.length > 0
        ? state.skuMatrix.map((s) => ({
            skuCode: s.skuCode,
            color: s.color,
            specs: s.specs,
            price: s.price,
            oldPrice: s.oldPrice,
            stock: s.stock,
          }))
        : null,
      sizeChartTemplateId: state.selectedSizeChartId || undefined,
      richDetails: state.richDetails
        .filter((b) => b.content || (b.bullets && b.bullets.length > 0))
        .map((b) => ({ type: b.type, content: b.content, bullets: b.bullets })),
      tabs: combinedTabs,
      bundleConfig: state.bundleEnabled ? { enabled: true, duoDiscount: state.duoDiscount, trioDiscount: state.trioDiscount } : { enabled: false, duoDiscount: 0, trioDiscount: 0 },
      privateServicesEnabled: state.privateServicesEnabled,
      isFlashSale: state.isFlashSale,
      isTrending: state.isTrending,
      isDealOfTheDay: state.isDealOfTheDay,
      badgeText: state.badgeText.trim() || null,
      bnplConfig: {
        enabled: state.bnplEnabled,
        enableKlarna: state.enableKlarna,
        klarnaInstallments: Number(state.klarnaInstallments),
        enableAfterpay: state.enableAfterpay,
        afterpayInstallments: Number(state.afterpayInstallments),
        enableEmi: state.enableEmi,
        emiTenures: state.emiTenures,
        enableCardlessEmi: state.enableCardlessEmi,
        installments: Number(state.klarnaInstallments || 4),
      },
      mixAndMatchConfig: {
        enabled: state.mamEnabled,
        lookTitle: state.mamTitle,
        lookQuote: state.mamQuote,
        modelImage: state.mamImage,
        itemIds: state.mamSelectedIds,
        discountPercent: Number(state.mamDiscount),
      },
      giftWrapAllowed: state.giftWrapAllowed,
      monogramAllowed: state.monogramAllowed,
      mtmAllowed: state.mtmAllowed,
      monogramX: state.monogramAllowed ? state.monogramX : undefined,
      monogramY: state.monogramAllowed ? state.monogramY : undefined,
      monogramWidth: state.monogramAllowed ? state.monogramWidth : undefined,
      monogramRotation: state.monogramRotation ? state.monogramRotation : undefined,
      arEnabled: state.arEnabled,
      arGltfUrl: state.arGltfUrlInput.trim() || null,
      arUsdzUrl: state.arUsdzUrlInput.trim() || null,
      threeSixtyEnabled: state.threeSixtyEnabled,
      passportConfig: {
        enabled: state.passportEnabled,
        manufacturingDate: state.passportMfgDate || undefined,
        factoryLocation: state.passportFactory || undefined,
        masterArtisan: state.passportArtisan || undefined,
        certificationCode: state.passportCertCode || undefined,
      },
      fbtConfig: state.fbtSelectedIds.length > 0 ? JSON.stringify({ productIds: state.fbtSelectedIds }) : null,
      threeSixtyFrames: state.threeSixtyInput ? state.threeSixtyInput.split(",").map((s) => s.trim()).filter(Boolean) : null,
      customTrustBadges: state.customTrustBadgesInput.length > 0 ? state.customTrustBadgesInput : null,
      // Denormalise outlet name alongside id so display never has to re-lookup.
      outletStock: JSON.stringify(
        Object.entries(state.productOutletStock).map(([outletId, stock]) => {
          const matched = outletsList.find((o) => o.id === outletId);
          return {
            outletId,
            outletName: matched ? `${matched.name} (${matched.city})` : "Flagship Outlet",
            stock: Number(stock || 0),
          };
        })
      ),
    };

    if (state.editingProduct) {
      // Preserve rating/review counters that aren't part of the form.
      const result = await updateProduct(state.editingProduct.id, {
        ...productPayload,
        id: state.editingProduct.id,
        rating: state.editingProduct.rating,
        reviewsCount: state.editingProduct.reviewsCount,
      });
      if (!result.success) {
        showToast(result.error || "Failed to update product in database.", "error");
        return;
      }
      showToast("Masterpiece updated successfully.", "success");
      await saveProductTranslations(state.editingProduct.id);
      setIsAddModalOpen(false);
      productForm.resetForm();
    } else {
      const result = await addProduct(productPayload);
      if (result.success) {
        showToast("Masterpiece added to catalog successfully.", "success");
        if (result.product?.id) {
          await saveProductTranslations(result.product.id);
        }
        setIsAddModalOpen(false);
        productForm.resetForm();
      } else {
        showToast(result.error || "Failed to save product in database.", "error");
      }
    }
  };

  // Persists the inline translation drafts for every language the admin
  // actually edited, through the same merge endpoint the Content Translations
  // tab uses. A failed language write never rolls the product save back —
  // the admin is told which part failed instead.
  const saveProductTranslations = async (productId: number) => {
    const state = useProductFormStore.getState();
    const draft = state.productTranslations;
    const langs = Object.keys(draft).filter((lang) => state.translationsEdited[lang]);
    if (langs.length === 0) return;

    let failures = 0;
    const savedLangs: Array<{ language: string; values: Record<string, string> }> = [];
    for (const lang of langs) {
      const d = draft[lang];
      const values: Record<string, unknown> = { ...d.simple };
      if (d.richDetails.length > 0) {
        values.richDetails = JSON.stringify(
          d.richDetails.map((b) => ({
            type: b.type,
            content: b.content,
            ...(b.bullets ? { bullets: b.bullets } : {}),
          }))
        );
      }
      if (d.tabs.length > 0) values.tabs = JSON.stringify(d.tabs);
      if (d.badges.length > 0) values.customTrustBadges = JSON.stringify(d.badges);
      if (d.sourcing.length > 0) values.sourcing = JSON.stringify(d.sourcing);
      values.passport = JSON.stringify(d.passport);

      try {
        const res = await fetch("/api/admin/translations", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model: "product", id: String(productId), language: lang, values }),
        });
        if (!res.ok) {
          failures += 1;
          continue;
        }
        savedLangs.push({ language: lang, values: values as Record<string, string> });
      } catch {
        failures += 1;
      }
    }

    // Merge each successful language back into the catalog so reopening the
    // edit modal rebuilds the inline panel from what was just saved instead
    // of the stale pre-save product row.
    savedLangs.forEach(({ language, values }) => patchProductTranslations(productId, language, values));

    if (failures > 0) {
      showToast(`Product saved, but ${failures} translation language(s) failed to save. Re-open translations and save again.`, "error");
    }
  };

  // ----- Product search & low-stock detection -----
  const [productSearchQuery, setProductSearchQuery] = useState("");

  const filteredProducts = useMemo(() => {
    if (!productSearchQuery.trim()) return products;
    const query = productSearchQuery.toLowerCase().trim();
    return products.filter(
      p => p.title.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        (p.sku && p.sku.toLowerCase().includes(query)) ||
        String(p.id).includes(query)
    );
  }, [products, productSearchQuery]);

  // Flattens SKUs / variants into one row per low-stock entry. Keyed by
  // product+sku (or product+color) so duplicates don't accumulate.
  const lowStockItems = useMemo(() => {
    const itemsMap = new Map<string, { productId: number; title: string; image: string; sku: string; color: string; stock: number }>();

    products.forEach(p => {
      if (p.skus && p.skus.length > 0) {
        p.skus.forEach(sku => {
          const stock = Number(sku.stock);
          if (stock <= 5) {
            const key = `${p.id}-${sku.skuCode}`;
            itemsMap.set(key, {
              productId: p.id,
              title: p.title,
              image: p.image,
              sku: sku.skuCode,
              color: sku.color,
              stock
            });
          }
        });
      } else if (p.variants && p.variants.length > 0) {
        p.variants.forEach((v) => {
          const stock = typeof v.stock === "number" ? v.stock : 0;
          if (stock <= 5) {
            const key = `${p.id}-${v.color}`;
            itemsMap.set(key, {
              productId: p.id,
              title: p.title,
              image: v.image || p.image,
              sku: p.sku || `#00${p.id}`,
              color: v.color || "Default",
              stock
            });
          }
        });
      }
    });

    return Array.from(itemsMap.values());
  }, [products]);

  return {
    isAddModalOpen,
    setIsAddModalOpen,
    productSearchQuery,
    setProductSearchQuery,
    existingCategories,
    handleEditClick,
    handleAddNewProductClick,
    handleCreateProduct,
    filteredProducts,
    lowStockItems,
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    updateProductPrice,
    showToast,
  };
}
