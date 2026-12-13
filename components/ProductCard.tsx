// components/ProductCard.tsx
"use client";

import type { FC } from "react";
import React, { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Heart, Eye, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
import { localizeText } from "@/lib/i18n-content";
import type { Product, Variant, ProductSKU } from "@/types/ecommerce";
import { PRODUCTS_DATA } from "@/lib/data";

interface ProductCardProps {
  product?: Product;
  priority?: boolean;
}

export const ProductCard: FC<ProductCardProps> = ({ product, priority = false }): JSX.Element => {
  const router = useRouter();
  const { addToCart, toggleWishlist, isInWishlist, openQuickView } = useCart();
  const { storeSettings } = useProducts();
  const { t, language } = useTranslation();
  const currency = storeSettings?.currencySymbol || "$";

  const [selectedVariantIndex, setSelectedVariantIndex] = useState<number>(0);
  const [added, setAdded] = useState<boolean>(false);

  // 3D Tilt and Dynamic Ambient Spotlight States
  const cardRef = useRef<HTMLElement | null>(null);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isFinePointer, setIsFinePointer] = useState<boolean>(false);
  const [glowPos, setGlowPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [tiltStyle, setTiltStyle] = useState<React.CSSProperties>({
    transform: "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)",
    transition: "transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)",
  });

  // Detect fine mouse pointer and respect user accessibility preferences
  useEffect(() => {
    if (typeof window !== "undefined") {
      const finePointer = window.matchMedia("(pointer: fine)").matches;
      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setIsFinePointer(finePointer && !prefersReducedMotion);
    }
  }, []);

  // Resolve the product from props or fallback to static data
  const item: Product = product ?? PRODUCTS_DATA[0];

  // Normalize variants to guarantee at least one item
  const variants: Variant[] =
    item.variants && item.variants.length > 0
      ? item.variants
      : [{ color: "Default", image: item.image }];

  const currentVariant: Variant =
    variants[selectedVariantIndex] || { image: item.image, color: "Default" };

  const isWishlisted = isInWishlist(item.id);

  // Sold-out detection: only when explicit stock data exists, so catalog
  // entries without stock fields are never falsely disabled. Missing stock
  // on an entry that does carry stock data counts as depleted.
  const isSoldOut = useMemo<boolean>(() => {
    const skus = item.skus && Array.isArray(item.skus) ? item.skus : [];
    const vars = item.variants && Array.isArray(item.variants) ? item.variants : [];
    const hasStockData =
      skus.some((s) => s.stock !== undefined && s.stock !== null) ||
      vars.some((v) => v.stock !== undefined && v.stock !== null);
    if (!hasStockData) return false;
    if (skus.length > 0) return skus.reduce((sum, s) => sum + (Number(s.stock) || 0), 0) <= 0;
    return vars.reduce((sum, v) => sum + (Number(v.stock) || 0), 0) <= 0;
  }, [item.skus, item.variants]);

  // Matches the selected variant color to a SKU in the product's SKU matrix
  const matchingSKU = useMemo<ProductSKU | null>(() => {
    if (!item.skus || !Array.isArray(item.skus) || item.skus.length === 0) {
      return null;
    }

    const currentVarColor = (currentVariant.color || "default").trim().toLowerCase();

    return (
      item.skus.find((s: ProductSKU) => {
        const skuColor = (s.color || "default").trim().toLowerCase();
        return skuColor === "default" || skuColor === currentVarColor;
      }) || null
    );
  }, [item.skus, currentVariant.color]);

  // Priority: SKU price > variant price > base product price
  const activePrice = useMemo(() => {
    if (matchingSKU && matchingSKU.price !== undefined && matchingSKU.price !== null) {
      return Number(matchingSKU.price);
    }
    if (
      currentVariant.price !== undefined &&
      currentVariant.price !== null &&
      currentVariant.price !== ""
    ) {
      return Number(currentVariant.price);
    }
    return item.price;
  }, [matchingSKU, currentVariant.price, item.price]);

  // Priority: SKU old price > variant old price > base product old price
  const activeOldPrice = useMemo(() => {
    if (matchingSKU && matchingSKU.oldPrice !== undefined && matchingSKU.oldPrice !== null) {
      return Number(matchingSKU.oldPrice);
    }
    if (currentVariant.oldPrice !== undefined && currentVariant.oldPrice !== null) {
      return Number(currentVariant.oldPrice);
    }
    return item.oldPrice;
  }, [matchingSKU, currentVariant.oldPrice, item.oldPrice]);

  // Calculate discount percentage if applicable
  const discount =
    activeOldPrice && activePrice && activeOldPrice > activePrice
      ? Math.round(((activeOldPrice - activePrice) / activeOldPrice) * 100)
      : null;

  // Resolve default attributes or sizes for accurate SKU matching
  const defaultSize = useMemo(() => {
    if (item.attributes && item.attributes.length > 0) {
      return item.attributes.map((attr) => `${attr.name}:${attr.values[0] || ""}`).join(", ");
    }
    if (item.sizes && item.sizes.length > 0) {
      return item.sizes[0];
    }
    return "Standard";
  }, [item.attributes, item.sizes]);

  // Dynamic 3D card tilt and spotlight mouse tracking
  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!isFinePointer || !cardRef.current) return;

    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    // Subtle luxury tilt: bounded to +/- 4.5 degrees
    const rotateX = ((y - centerY) / centerY) * -4.5;
    const rotateY = ((x - centerX) / centerX) * 4.5;

    setTiltStyle({
      transform: `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.015, 1.015, 1.015)`,
      transition: "transform 0.1s linear",
    });

    setGlowPos({ x, y });
  };

  const handleMouseEnter = () => {
    if (!isFinePointer) return;
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setTiltStyle({
      transform: "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)",
      transition: "transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)",
    });
  };

  const handleAddToCart = (e: React.MouseEvent<HTMLButtonElement>): void => {
    e.stopPropagation();
    e.preventDefault();
    if (isSoldOut) return;
    addToCart(item, currentVariant, defaultSize, true, activePrice, activePrice);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  // Opens the quick view modal for the product
  const handleQuickViewTrigger = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    openQuickView(item);
  };

  return (
    <article
      ref={cardRef}
      onClick={() => router.push(`/product/${item.id}`)}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        ...tiltStyle,
        transformStyle: "preserve-3d",
      }}
      className="group relative flex flex-col bg-[var(--card-bg)] border border-[var(--border)] hover:border-[var(--gold)]/70 hover:shadow-luxe transition-luxe cursor-pointer overflow-hidden rounded-2xl w-full max-w-sm select-none"
    >
      {/* Gold hairline accent revealed along the top edge on hover */}
      <div className="luxe-hairline absolute top-0 inset-x-0 z-30 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
      {/* Dynamic ambient spotlight glow tracking mouse */}
      {isFinePointer && (
        <div
          style={{
            opacity: isHovered ? 1 : 0,
            background: `radial-gradient(380px circle at ${glowPos.x}px ${glowPos.y}px, var(--gold-glow-soft), transparent 75%)`,
            transition: "opacity 0.4s ease-out",
          }}
          className="pointer-events-none absolute inset-0 z-30 will-change-transform"
        />
      )}

      {/* Image container with quick view overlay and wishlist button */}
      <div className="relative aspect-square overflow-hidden bg-[var(--bg)] block">
        <Link href={`/product/${item.id}`} onClick={(e) => e.stopPropagation()} className="block w-full h-full">
          <Image
            src={currentVariant.image}
            alt={item.title}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            priority={priority}
            className="object-cover block group-hover:scale-105 transition-transform duration-1000 ease-out"
          />
        </Link>

        {/* Gradient overlay on hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

        {/* Quick view button with dynamic localization */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-20 pointer-events-none">
          <button
            type="button"
            onClick={handleQuickViewTrigger}
            className="pointer-events-auto inline-flex items-center gap-1.5 font-sans text-[9px] tracking-[0.2em] uppercase text-[#FAF9F6] border-b border-[#FAF9F6]/60 pb-0.5 translate-y-2 group-hover:translate-y-0 transition-all duration-500 hover:text-[var(--gold)] hover:border-[var(--gold)] hover:shadow-gold-glow cursor-pointer bg-black/50 backdrop-blur-md px-3.5 py-1.5 rounded-full shadow-lg"
          >
            <Eye size={11} strokeWidth={1.5} /> {t("product.quick_view", "Quick View")}
          </button>
        </div>

        {/* Discount, Custom Badge and wishlist button */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex justify-between items-start pointer-events-none z-20">
          <div className="flex flex-col gap-1 items-start">
            {discount && (
              <span className="bg-[var(--gold)] text-[var(--black)] font-sans text-[8px] md:text-[9.5px] font-bold tracking-wider uppercase px-2 py-0.5 shadow-sm rounded-xs">
                −{discount}%
              </span>
            )}
            {item.badgeText && (
              <span className="bg-black/85 backdrop-blur-md text-[var(--gold)] border border-[var(--gold)]/40 font-sans text-[7.5px] md:text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-xs shadow-md">
                {localizeText(item, language, "badgeText", item.badgeText)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(item);
            }}
            title={isWishlisted ? t("product.remove_from_wishlist", "Remove from Wishlist") : t("product.add_to_wishlist", "Add to Wishlist")}
            aria-label={t("product.toggle_wishlist_aria", "Toggle Wishlist")}
            className={`w-7 h-7 md:w-9 md:h-9 rounded-full flex items-center justify-center cursor-pointer transition-all duration-300 pointer-events-auto backdrop-blur-md border ${
              isWishlisted
                ? "bg-[var(--gold)] border-[var(--gold)] text-[var(--black)]"
                : "bg-black/50 border-white/25 text-[#FAF9F6] hover:border-[var(--gold)] hover:text-[var(--gold)]"
            }`}
          >
            <Heart size={11} strokeWidth={2} fill={isWishlisted ? "currentColor" : "none"} />
          </button>
        </div>
      </div>

      {/* Product details: category, title, pricing, swatches, and add-to-cart */}
      <div className="p-3 md:p-4 flex-1 flex flex-col justify-between text-left">
        <div className="block">
          {/* Category and rating row */}
          <div className="flex justify-between items-center gap-2 min-w-0">
            <span className="font-sans text-[8px] md:text-[10px] tracking-wider text-[var(--gold)] uppercase font-semibold truncate block min-w-0 flex-1">
              {localizeText(item, language, "category", item.category)}
            </span>
            <div className="flex items-center gap-0.5 shrink-0 select-none">
              {(item.reviewsCount || 0) > 0 && (
                <>
                  {Array.from({ length: 5 }, (_, i) => (
                    <span
                      key={i}
                      className={`text-[8px] md:text-[10px] leading-none ${
                        i < Math.round(item.rating || 5)
                          ? "text-[var(--gold)]"
                          : "text-[var(--border)]"
                      }`}
                    >
                      ★
                    </span>
                  ))}
                  <span className="text-[7.5px] md:text-[8.5px] text-[var(--muted)] ml-0.5 font-mono font-medium">
                    ({item.reviewsCount || 0})
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Product title */}
          <Link href={`/product/${item.id}`} onClick={(e) => e.stopPropagation()} className="block">
            <h3 className="font-serif text-sm md:text-lg font-normal leading-snug mt-1.5 text-[var(--text)] group-hover:text-[var(--gold)] transition-colors duration-350 tracking-[0.02em] line-clamp-2 h-[2.5em] overflow-hidden">
              {localizeText(item, language, "title", item.title)}
            </h3>
          </Link>

          {/* Pricing with discount display */}
          <Link href={`/product/${item.id}`} onClick={(e) => e.stopPropagation()} className="flex items-baseline gap-2 mt-1.5 select-none">
            <span className="font-serif text-base md:text-lg font-medium text-[var(--text)]">
              {currency}{activePrice.toLocaleString()}
            </span>
            {activeOldPrice && activeOldPrice > activePrice && (
              <span className="font-sans text-[10px] md:text-xs font-light text-[var(--muted)] line-through">
                {currency}{activeOldPrice.toLocaleString()}
              </span>
            )}
          </Link>
        </div>

        {/* Variant swatches and add-to-cart button */}
        <div className="mt-3 space-y-2.5">
          {variants.length > 1 && (
            <div className="flex items-center gap-1 flex-wrap">
              {variants.map((variant, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
                    e.stopPropagation();
                    setSelectedVariantIndex(index);
                  }}
                  title={variant.color}
                  aria-label={t("product.select_variant_aria", "Select {color}").replace("{color}", variant.color)}
                  className={`relative w-6 h-8 md:w-9 md:h-11 overflow-hidden cursor-pointer transition-all duration-200 bg-none p-0 ${
                    index === selectedVariantIndex
                      ? "outline outline-[1.5px] outline-[var(--gold)] outline-offset-1 opacity-100"
                      : "opacity-60 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={variant.image}
                    alt={variant.color}
                    fill
                    sizes="(max-width: 768px) 24px, 36px"
                    className="object-cover block"
                  />
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isSoldOut}
            aria-disabled={isSoldOut}
            className={`w-full py-2 md:py-3 px-1 sm:px-2 md:px-3 font-sans text-[7.5px] min-[360px]:text-[8px] sm:text-[9px] md:text-xs font-semibold tracking-normal min-[360px]:tracking-wider md:tracking-widest uppercase border flex items-center justify-center gap-1 md:gap-1.5 transition-all duration-300 whitespace-nowrap overflow-hidden ${
              isSoldOut
                ? "bg-[var(--border)]/40 border-[var(--border)] text-[var(--muted)] cursor-not-allowed"
                : added
                ? "bg-[var(--gold)] border-[var(--gold)] text-[var(--black)]"
                : "bg-transparent border-[var(--border)] text-[var(--gold)] hover:bg-[var(--gold)] hover:text-[var(--black)] hover:border-[var(--gold)]"
            }`}
          >
            {isSoldOut ? (
              <>{t("product.soldOut", "Sold Out")}</>
            ) : added ? (
              <>✓ {t("product.added", "Added")}</>
            ) : (
              <>
                <ShoppingBag size={11} strokeWidth={1.5} className="shrink-0" />
                <span className="truncate">
                  {t("product.add_to_bag", "Add to Bag")}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
