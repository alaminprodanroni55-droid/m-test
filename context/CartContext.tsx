// context/CartContext.tsx
"use client";

import type {
  ReactNode} from "react";
import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useSession } from "next-auth/react";
import { trackAddToCart } from "@/lib/analytics";
import type { Product, Variant, CartItem } from "@/types/ecommerce";
import { useProducts } from "./ProductsContext";
import { useFeedback } from "./FeedbackContext";
import { useTranslation } from "./LanguageContext";
import { recalculateCartItems, findMatchingSKU } from "@/lib/cartCalculations";

interface CartContextType {
  cart: CartItem[];
  wishlist: Product[];
  toggleWishlist: (product: Product) => void;
  clearWishlist: () => void;
  isInWishlist: (productId: number) => boolean;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  totalItems: number;
  subtotal: number;
  addToCart: (
    product: Product,
    variant: Variant,
    size: string,
    openDrawer?: boolean,
    customPrice?: number | null,
    originalPrice?: number | null,
    promoType?: "bundle" | "lookbook" | "standard"
  ) => boolean;
  addBundleToCart: (
    product: Product,
    bundleItems: { variant: Variant; size: string; price: number; originalPrice: number }[]
  ) => void;
  updateQuantity: (cartItemId: string, amount: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
  updateCartItemVariant: (cartItemId: string, newColor: string, newSize: string) => void;
  hideBottomNav: boolean;
  setHideBottomNav: (hide: boolean) => void;
  quickViewProduct: Product | null;
  openQuickView: (product: Product) => void;
  closeQuickView: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  // Mirrors the cart so handlers can validate and report success/failure
  // synchronously instead of firing side effects inside state updaters.
  const cartRef = useRef<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  // Marks the logged-in patron whose server wishlist has been merged into
  // local state; null once signed out so the next login re-syncs.
  const wishlistSyncedForRef = useRef<string | null>(null);
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [hideBottomNav, setHideBottomNav] = useState<boolean>(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [isClientReady, setIsClientReady] = useState<boolean>(false);

  const { products, storeSettings } = useProducts();
  const { showToast } = useFeedback();
  const { t } = useTranslation();
  const { status, data: sessionData } = useSession();

  // Dynamic fee configuration resolved from global store settings
  const dynamicMonogramFee = Number(storeSettings?.monogramFee ?? 15);
  const dynamicMtmPercent = Number(storeSettings?.mtmPercent ?? 25);

  // Subtle haptic vibration for supported mobile devices
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(15);
      } catch (_err) {}
    }
  }, []);

  const openQuickView = useCallback((product: Product) => {
    setQuickViewProduct(product);
  }, []);

  const closeQuickView = useCallback(() => {
    setQuickViewProduct(null);
  }, []);

  // Restore cart and wishlist from browser storage on mount
  useEffect(() => {
    setIsClientReady(true);

    try {
      const savedCart = localStorage.getItem("maison_cart");
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) {
          setCart(parsed);
        } else {
          localStorage.removeItem("maison_cart");
        }
      }
    } catch (error) {
      console.warn("[CartContext] Failed to parse cart from storage:", error);
      localStorage.removeItem("maison_cart");
    }

    try {
      const savedWishlist = localStorage.getItem("maison_wishlist");
      if (savedWishlist) {
        const parsed = JSON.parse(savedWishlist);
        if (Array.isArray(parsed)) {
          setWishlist(parsed);
        } else {
          localStorage.removeItem("maison_wishlist");
        }
      }
    } catch (error) {
      console.warn("[CartContext] Failed to parse wishlist from storage:", error);
      localStorage.removeItem("maison_wishlist");
    }
  }, []);

  // Keep the ref in sync with whatever wrote to cart state last
  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  // Sync cart changes to localStorage
  useEffect(() => {
    if (!isClientReady) return;
    try {
      if (cart.length > 0) {
        localStorage.setItem("maison_cart", JSON.stringify(cart));
      } else {
        localStorage.removeItem("maison_cart");
      }
    } catch (error) {
      console.error("[CartContext] Storage sync error for cart:", error);
    }
  }, [cart, isClientReady]);

  // [FIX] Lightweight Wishlist Storage: ভারী ফিল্ড (4K zoom, passport, rich blocks) বাদ দিয়ে কেবল প্রয়োজনীয় ডাটা সেভ করা
  useEffect(() => {
    if (!isClientReady) return;
    try {
      if (wishlist.length > 0) {
        const lightweightWishlist = wishlist.map((p) => ({
          id: p.id,
          title: p.title,
          price: p.price,
          oldPrice: p.oldPrice,
          image: p.image,
          category: p.category,
          rating: p.rating,
          reviewsCount: p.reviewsCount,
          variants: p.variants?.slice(0, 3).map((v) => ({ color: v.color, image: v.image })),
          sizes: p.sizes,
        }));
        localStorage.setItem("maison_wishlist", JSON.stringify(lightweightWishlist));

        // Logged-in patrons get the same snapshot mirrored to their account
        // so the wishlist follows them across devices. Fire-and-forget; the
        // next login's merge pass is the source of truth for conflicts.
        if (wishlistSyncedForRef.current) {
          fetch("/api/patron", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ wishlist: lightweightWishlist }),
          }).catch(() => {});
        }
      } else {
        localStorage.removeItem("maison_wishlist");
        if (wishlistSyncedForRef.current) {
          fetch("/api/patron", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ wishlist: [] }),
          }).catch(() => {});
        }
      }
    } catch (error) {
      console.error("[CartContext] Storage sync error for wishlist:", error);
    }
  }, [wishlist, isClientReady]);

  // Server wishlist sync: once per login, union the account's saved snapshot
  // with the local one (local items survive; nothing the patron saved on
  // another device is silently dropped). The persist effect above then
  // re-saves the merged list to both storage targets.
  useEffect(() => {
    if (!isClientReady) return;
    const email = sessionData?.user?.email;
    if (status === "authenticated" && email && wishlistSyncedForRef.current !== email) {
      wishlistSyncedForRef.current = email;
      fetch("/api/patron")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const serverList = Array.isArray(data?.wishlist) ? data.wishlist : [];
          if (serverList.length === 0) return;
          setWishlist((prev) => {
            const byId = new Map<number, Product>();
            serverList.forEach((p: Product) => {
              if (typeof p?.id === "number") byId.set(p.id, p);
            });
            prev.forEach((p) => {
              if (!byId.has(p.id)) byId.set(p.id, p);
            });
            return Array.from(byId.values());
          });
        })
        .catch(() => {});
    } else if (status === "unauthenticated") {
      wishlistSyncedForRef.current = null;
    }
  }, [status, sessionData, isClientReady]);

  // Recalculate dynamic discounts when product catalog or settings change
  useEffect(() => {
    if (products.length > 0) {
      setCart((prev) =>
        prev.length > 0 ? recalculateCartItems(prev, products, dynamicMonogramFee, dynamicMtmPercent) : prev
      );
    }
  }, [products, dynamicMonogramFee, dynamicMtmPercent]);

  // Primary Add to Cart handler with inventory validation and promotion isolation.
  // Runs synchronously against cartRef so analytics and the drawer only react
  // when the add actually succeeded; returns false when validation rejected it.
  const addToCart = useCallback((
    product: Product,
    variant: Variant,
    size: string,
    openDrawer: boolean = true,
    customPrice: number | null = null,
    originalPrice: number | null = null,
    promoType: "bundle" | "lookbook" | "standard" = "standard"
  ): boolean => {
    triggerHaptic();

    // Honest stock semantics: null means unknown (missing or non-numeric
    // data) — it never grants an arbitrary allowance; only verified stock
    // blocks the add.
    let availableStock: number | null = null;
    let resolvedSize = size;
    const matchedSku = findMatchingSKU(product.skus, variant.color, size);

    if (matchedSku && typeof matchedSku.stock === "number") {
      availableStock = matchedSku.stock;
      // Hydrate a truly generic size ("", "Standard") from the matched SKU
      // for accurate invoices and drawer display; a real size like "M" stays
      // as-is so the stored row and its dedupe key never drift apart.
      if ((!size || size === "Standard") && matchedSku.specs && Object.keys(matchedSku.specs).length > 0) {
        resolvedSize = Object.entries(matchedSku.specs).map(([k, v]) => `${k}:${v}`).join(", ");
      }
    } else if (product.skus && Array.isArray(product.skus) && product.skus.length > 0) {
      // Aggregate available stock for this variant color if SKU Matrix is active
      const skusForColor = product.skus.filter(
        (s) => (s.color || "default").trim().toLowerCase() === (variant.color || "default").trim().toLowerCase()
      );
      const numericStocks = skusForColor.map((s) => s.stock).filter((n): n is number => typeof n === "number");
      if (numericStocks.length > 0) {
        availableStock = numericStocks.reduce((sum, s) => sum + s, 0);
      }
    } else if (typeof variant.stock === "number" && variant.stock > 0) {
      availableStock = variant.stock;
    } else if (variant.stock && Number(variant.stock) > 0) {
      availableStock = Number(variant.stock);
    }

    const cartItemId = `${product.id}-${variant.color}-${resolvedSize}-${promoType}`;
    const currentCart = cartRef.current;
    const existingIndex = currentCart.findIndex((item) => item.cartItemId === cartItemId);
    const currentQty = existingIndex > -1 ? currentCart[existingIndex].quantity : 0;

    if (availableStock !== null && currentQty + 1 > availableStock) {
      showToast(
        availableStock <= 0
          ? t("cart.addToCartOutOfStock", '"{title}" ({color}) is currently out of stock.')
              .replace("{title}", product.title)
              .replace("{color}", variant.color)
          : t("cart.stockLimit", "Only {count} units available in stock for this selection.")
              .replace("{count}", String(availableStock)),
        "error"
      );
      return false;
    }

    const activePrice = customPrice !== null ? customPrice : product.price;
    const activeOriginalPrice =
      originalPrice !== null
        ? originalPrice
        : customPrice !== null
        ? customPrice
        : variant.price || product.price;

    let nextCart: CartItem[];
    if (existingIndex > -1) {
      nextCart = currentCart.map((item, idx) =>
        idx === existingIndex
          ? {
              ...item,
              quantity: item.quantity + 1,
              price: activePrice,
              originalPrice: activeOriginalPrice,
            }
          : item
      );
    } else {
      nextCart = [
        ...currentCart,
        {
          cartItemId,
          id: product.id,
          name: product.title,
          price: activePrice,
          originalPrice: activeOriginalPrice,
          image: variant.image,
          color: variant.color,
          size: resolvedSize,
          quantity: 1,
          promoType,
        },
      ];
    }

    const recalculated = recalculateCartItems(nextCart, products, dynamicMonogramFee, dynamicMtmPercent);
    cartRef.current = recalculated;
    setCart(recalculated);

    if (openDrawer) setCartOpen(true);
    trackAddToCart({
      id: product.id,
      title: product.title,
      category: product.category,
      price: customPrice !== null ? customPrice : product.price,
      quantity: 1,
    });
    return true;
  }, [products, dynamicMonogramFee, dynamicMtmPercent, showToast, triggerHaptic, t]);

  // Adds an entire bundle atomically with multi-attribute SKU inventory evaluation
  const addBundleToCart = useCallback((
    product: Product,
    bundleItems: { variant: Variant; size: string; price: number; originalPrice: number }[]
  ) => {
    triggerHaptic();

    const nextCart = [...cartRef.current];
    let addedAny = false;

    for (const bItem of bundleItems) {
      // Tag bundle items with distinct promo identifier
      const cartItemId = `${product.id}-${bItem.variant.color}-${bItem.size}-bundle`;
      const existingIndex = nextCart.findIndex((i) => i.cartItemId === cartItemId);

      // Resolve accurate SKU inventory — unknown stock never grants an allowance
      let availableStock: number | null = null;
      const matchedSku = findMatchingSKU(product.skus, bItem.variant.color, bItem.size);

      if (matchedSku && typeof matchedSku.stock === "number") {
        availableStock = matchedSku.stock;
      } else if (typeof bItem.variant.stock === "number") {
        availableStock = bItem.variant.stock;
      } else if (bItem.variant.stock && Number(bItem.variant.stock) > 0) {
        availableStock = Number(bItem.variant.stock);
      }

      const currentQty = existingIndex > -1 ? nextCart[existingIndex].quantity : 0;
      if (availableStock !== null && currentQty + 1 > availableStock) {
        showToast(
          t("cart.bundleStockLimit", 'Only {count} units available in stock for "{title}" ({color}).')
            .replace("{count}", String(availableStock))
            .replace("{title}", product.title)
            .replace("{color}", bItem.variant.color),
          "error"
        );
        continue;
      }

      if (existingIndex > -1) {
        nextCart[existingIndex] = {
          ...nextCart[existingIndex],
          quantity: nextCart[existingIndex].quantity + 1,
          price: bItem.price,
          originalPrice: bItem.originalPrice,
        };
      } else {
        nextCart.push({
          cartItemId,
          id: product.id,
          name: product.title,
          price: bItem.price,
          originalPrice: bItem.originalPrice,
          image: bItem.variant.image,
          color: bItem.variant.color,
          size: bItem.size,
          quantity: 1,
          promoType: "bundle",
        });
      }
      addedAny = true;
    }

    if (!addedAny) return;

    const recalculated = recalculateCartItems(nextCart, products, dynamicMonogramFee, dynamicMtmPercent);
    cartRef.current = recalculated;
    setCart(recalculated);
    setCartOpen(true);
  }, [products, dynamicMonogramFee, dynamicMtmPercent, showToast, triggerHaptic, t]);

  // Toggle item in wishlist
  const toggleWishlist = useCallback(
    (product: Product) => {
      triggerHaptic();
      setWishlist((prevWishlist) => {
        const exists = prevWishlist.some((item) => item.id === product.id);
        if (exists) {
          showToast(
            t("wishlist.removed", 'Removed "{title}" from saved wishlist.').replace("{title}", product.title),
            "info"
          );
          return prevWishlist.filter((item) => item.id !== product.id);
        } else {
          showToast(
            t("wishlist.saved", 'Saved "{title}" to your private wishlist.').replace("{title}", product.title),
            "success"
          );
          return [...prevWishlist, product];
        }
      });
    },
    [showToast, triggerHaptic, t]
  );

  // Bulk clear: one state set, no per-item toasts (the caller announces it).
  const clearWishlist = useCallback(() => {
    setWishlist([]);
  }, []);

  // Verify wishlist existence
  const isInWishlist = useCallback(
    (productId: number): boolean => {
      return wishlist.some((item) => item.id === productId);
    },
    [wishlist]
  );

  // Updates item quantity while enforcing SKU inventory constraints
  const updateQuantity = useCallback((cartItemId: string, amount: number) => {
    triggerHaptic();
    setCart((prevCart) => {
      const target = prevCart.find((item) => item.cartItemId === cartItemId);
      if (!target) return prevCart;

      const prod = products.find((p) => p.id === target.id);
      // Honest stock semantics: null means stock is unknown (missing or
      // non-numeric data), which must never be treated as an arbitrary
      // 35-unit allowance. Only a real numeric stock caps the quantity.
      let maxStock: number | null = null;

      if (prod) {
        const matchedSKU = findMatchingSKU(prod.skus, target.color, target.size);
        if (matchedSKU && typeof matchedSKU.stock === "number") {
          maxStock = matchedSKU.stock;
        } else {
          const matchedVariant = prod.variants?.find(
            (v) => (v.color || "").trim().toLowerCase() === (target.color || "").trim().toLowerCase()
          );
          if (matchedVariant && typeof matchedVariant.stock === "number") {
            maxStock = matchedVariant.stock;
          }
        }
      }

      const newQty = target.quantity + amount;

      if (maxStock !== null && amount > 0 && newQty > maxStock) {
        showToast(
          t("cart.stockLimit", "Only {count} units available in stock for this selection.")
            .replace("{count}", String(maxStock)),
          "error"
        );
        return prevCart;
      }

      const nextCart = prevCart
        .map((item) => {
          if (item.cartItemId === cartItemId) {
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter((item): item is CartItem => item !== null);

      return recalculateCartItems(nextCart, products, dynamicMonogramFee, dynamicMtmPercent);
    });
  }, [products, dynamicMonogramFee, dynamicMtmPercent, showToast, triggerHaptic, t]);

  // Empties the whole bag in one state update instead of one recalculate per item.
  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  // Decrements unit or removes item, recalculating progressive tier discounts
  const removeItem = useCallback((cartItemId: string) => {
    triggerHaptic();
    setCart((prevCart) => {
      const target = prevCart.find((i) => i.cartItemId === cartItemId);
      if (!target) return prevCart;

      let nextCart: CartItem[];
      // If item has multiple quantity in cart, decrement by 1 instead of wiping out the row
      if (target.quantity > 1) {
        nextCart = prevCart.map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        );
      } else {
        nextCart = prevCart.filter((item) => item.cartItemId !== cartItemId);
      }

      return recalculateCartItems(nextCart, products, dynamicMonogramFee, dynamicMtmPercent);
    });
  }, [products, dynamicMonogramFee, dynamicMtmPercent, triggerHaptic]);

  // Safe in-cart variant switcher
  const updateCartItemVariant = useCallback((cartItemId: string, newColor: string, newSize: string) => {
    triggerHaptic();

    setCart((prevCart) => {
      const targetItem = prevCart.find((i) => i.cartItemId === cartItemId);
      if (!targetItem) return prevCart;

      const prod = products.find((p) => p.id === targetItem.id);
      if (!prod) return prevCart;

      if (
        targetItem.size &&
        (targetItem.size.includes("Bespoke") ||
          targetItem.size.includes("Monogram") ||
          targetItem.size.includes("Gift Wrapped"))
      ) {
        showToast(t("cart.personalizedLocked", "Personalized items cannot be modified directly from bag."), "info");
        return prevCart;
      }

      const rawVariants: Variant[] = Array.isArray(prod.variants)
        ? prod.variants
        : typeof prod.variants === "string"
        ? JSON.parse(prod.variants)
        : [];

      const targetVariant =
        rawVariants.find(
          (v: Variant) => (v.color || "").trim().toLowerCase() === newColor.trim().toLowerCase()
        ) || rawVariants[0] || { color: newColor, image: targetItem.image, price: prod.price };

      let resolvedPrice = prod.price || targetItem.price || 0;
      if (targetVariant.price !== undefined && targetVariant.price !== null && targetVariant.price !== "") {
        const numPrice = Number(targetVariant.price);
        if (numPrice > 0) resolvedPrice = numPrice;
      }

      // Honest stock semantics: null means unknown (missing or non-numeric
      // data) — it never grants an arbitrary allowance, and only verified
      // stock blocks the switch or caps the carried-over quantity.
      let availableStock: number | null = null;
      const matchedSku = findMatchingSKU(prod.skus, newColor, newSize);

      if (matchedSku && typeof matchedSku.stock === "number") {
        availableStock = matchedSku.stock;
        if (Number(matchedSku.price) > 0) resolvedPrice = Number(matchedSku.price);
      } else if (targetVariant.stock !== undefined && targetVariant.stock !== null && targetVariant.stock !== "") {
        const parsedStock = Number(targetVariant.stock);
        if (Number.isFinite(parsedStock)) availableStock = parsedStock;
      }

      // Block switching to an out-of-stock variant
      if (availableStock !== null && availableStock <= 0) {
        showToast(
          t("cart.variantOutOfStock", '"{title}" ({color} · {size}) is out of stock.')
            .replace("{title}", prod.title)
            .replace("{color}", newColor)
            .replace("{size}", newSize),
          "error"
        );
        return prevCart;
      }

      // Block if current cart quantity exceeds available stock of the new variant
      const currentQty = Math.max(1, targetItem.quantity || 1);
      if (availableStock !== null && currentQty > availableStock) {
        showToast(
          t("cart.variantStockLimit", "Only {count} units available for {color} · {size}. Please reduce quantity.")
            .replace("{count}", String(availableStock))
            .replace("{color}", newColor)
            .replace("{size}", newSize),
          "error"
        );
        return prevCart;
      }

      const guaranteedQuantity = Math.min(currentQty, availableStock !== null && availableStock > 0 ? availableStock : currentQty);
      const newCartItemId = `${targetItem.id}-${newColor}-${newSize}-${targetItem.promoType || "standard"}`;

      const existingCombinationIndex = prevCart.findIndex(
        (i) => i.cartItemId === newCartItemId && i.cartItemId !== cartItemId
      );

      let nextCart: CartItem[];

      if (existingCombinationIndex > -1) {
        const existingItem = prevCart[existingCombinationIndex];
        const mergedQuantity = Math.min(
          existingItem.quantity + currentQty,
          availableStock !== null && availableStock > 0 ? availableStock : existingItem.quantity + currentQty
        );

        nextCart = prevCart
          .filter((i) => i.cartItemId !== cartItemId)
          .map((i) =>
            i.cartItemId === newCartItemId
              ? {
                  ...i,
                  quantity: Math.max(1, mergedQuantity),
                  price: resolvedPrice,
                  originalPrice: resolvedPrice,
                  image: targetVariant.image || i.image,
                }
              : i
          );
        showToast(
          t("cart.variantMerged", "Merged into existing {color} · {size} in bag.")
            .replace("{color}", newColor)
            .replace("{size}", newSize),
          "info"
        );
      } else {
        nextCart = prevCart.map((i) =>
          i.cartItemId === cartItemId
            ? {
                ...i,
                cartItemId: newCartItemId,
                color: newColor,
                size: newSize,
                image: targetVariant.image || i.image,
                price: resolvedPrice,
                originalPrice: resolvedPrice,
                quantity: Math.max(1, guaranteedQuantity),
              }
            : i
        );
        showToast(
          t("cart.selectionUpdated", "Selection updated to {color} · {size}.")
            .replace("{color}", newColor)
            .replace("{size}", newSize),
          "success"
        );
      }

      return recalculateCartItems(nextCart, products, dynamicMonogramFee, dynamicMtmPercent);
    });
  }, [products, dynamicMonogramFee, dynamicMtmPercent, showToast, triggerHaptic, t]);

  const totalItems = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const subtotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);

  const value = useMemo(
    () => ({
      cart,
      wishlist,
      toggleWishlist,
      clearWishlist,
      isInWishlist,
      cartOpen,
      setCartOpen,
      searchOpen,
      setSearchOpen,
      totalItems,
      subtotal,
      addToCart,
      addBundleToCart,
      updateQuantity,
      removeItem,
      clearCart,
      updateCartItemVariant,
      hideBottomNav,
      setHideBottomNav,
      quickViewProduct,
      openQuickView,
      closeQuickView,
    }),
    [
      cart,
      wishlist,
      toggleWishlist,
      clearWishlist,
      isInWishlist,
      cartOpen,
      searchOpen,
      totalItems,
      subtotal,
      addToCart,
      addBundleToCart,
      updateQuantity,
      removeItem,
      clearCart,
      updateCartItemVariant,
      hideBottomNav,
      quickViewProduct,
      openQuickView,
      closeQuickView,
    ]
  );

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
