"use client";

// app/wishlist/WishlistClient.tsx
// This client component renders the user's saved wishlist page. It provides
// bulk operations such as moving all items to the shopping cart, sharing the
// wishlist via social share or link copying, and clearing the entire wishlist
// with a confirmation dialog. The component integrates with the cart and
// feedback contexts to provide a seamless user experience.

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Heart, ArrowLeft, ShoppingBag, Trash2, Sparkles, Share2 } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useFeedback } from "@/context/FeedbackContext";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
import { ProductCard } from "@/components/ProductCard";
import { PAGE_CONTAINER } from "@/components/ui/PageContainer";
import type { Product } from "@/types/ecommerce";

export default function WishlistClient() {
  const { wishlist, toggleWishlist, clearWishlist, addToCart, setCartOpen } = useCart();
  const { showToast, showConfirm } = useFeedback();
  const { products, storeSettings } = useProducts();
  const { t } = useTranslation();

  const brandName = storeSettings?.storeName || "Maison";
  const [mounted, setMounted] = useState(false);

  // Resolve saved entries onto their live catalog products so the cards show
  // current price, badges, translations, and stock — never a stale browser
  // snapshot. Entries whose product left the catalog are counted honestly;
  // when the catalog has not loaded yet (empty list), the wishlist is shown
  // as-is rather than vanishing behind an unknown filter.
  const { availableWishlist, droppedCount } = useMemo(() => {
    if (!products || products.length === 0) {
      return { availableWishlist: wishlist, droppedCount: 0 };
    }
    const productById = new Map(products.map((p) => [p.id, p]));
    const resolved: Product[] = [];
    wishlist.forEach((saved) => {
      const live = productById.get(saved.id);
      if (live) resolved.push(live);
    });
    return { availableWishlist: resolved, droppedCount: wishlist.length - resolved.length };
  }, [wishlist, products]);

  // Provides subtle haptic feedback on supported mobile devices.
  const triggerHaptic = () => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try { navigator.vibrate(15); } catch (_e) {}
    }
  };

  useEffect(() => setMounted(true), []);

  // Bulk add all wishlist items to the shopping bag, reporting the honest
  // outcome: addToCart refuses out-of-stock lines, so the count of items
  // actually added (not the wishlist length) drives the toast.
  const handleMoveAllToBag = () => {
    if (availableWishlist.length === 0) return;
    triggerHaptic();

    let addedCount = 0;
    let skippedCount = 0;
    availableWishlist.forEach((product) => {
      const variant = product.variants?.[0] || { color: "Default", image: product.image };
      const defaultSize = product.sizes && product.sizes.length > 0 ? product.sizes[0] : "Standard";
      if (addToCart(product, variant, defaultSize, false)) addedCount += 1;
      else skippedCount += 1;
    });

    if (addedCount > 0) {
      setCartOpen(true);
      showToast(
        skippedCount > 0
          ? t("wishlist.movedToBagPartial", "{added} item(s) moved to your bag; {skipped} were unavailable and skipped.")
              .replace("{added}", String(addedCount))
              .replace("{skipped}", String(skippedCount))
          : t("wishlist.movedToBag", "{count} saved masterpiece(s) moved to your shopping bag!").replace("{count}", String(addedCount)),
        "success"
      );
    } else {
      showToast(t("wishlist.noneAdded", "These items are currently unavailable and could not be added to your bag."), "error");
    }
  };

  // Share the wishlist honestly: the collection lives in this browser's
  // storage, so the link points at the shop and the message itself lists the
  // saved pieces — the recipient is never promised a wishlist page that
  // does not exist.
  const handleShareWishlist = async () => {
    if (availableWishlist.length === 0) return;
    triggerHaptic();

    const shareUrl = `${window.location.origin}/shop`;
    const savedTitles = availableWishlist
      .slice(0, 5)
      .map((p) => p.title)
      .join(", ");
    const listedCount = Math.min(5, availableWishlist.length);
    const shareText = t("wishlist.shareText", "Check out my curated luxury wishlist on {store}: {titles}{more} — {count} piece{plural} in total!")
      .replace("{store}", brandName)
      .replace("{titles}", savedTitles)
      .replace("{more}", availableWishlist.length > 5 ? "…" : "")
      .replace("{count}", String(availableWishlist.length))
      .replace("{plural}", listedCount === 1 ? "" : "s");

    if (typeof window !== "undefined" && navigator.share) {
      navigator
        .share({
          title: t("wishlist.shareTitle", "My {store} Curated Wishlist").replace("{store}", brandName),
          text: shareText,
          url: shareUrl,
        })
        .catch(() => {});
    } else if (typeof window !== "undefined") {
      try {
        await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
        showToast(t("wishlist.linkCopied", "Wishlist collection link copied to clipboard!"), "success");
      } catch (_err) {
        showToast(t("wishlist.shareFailed", "Could not copy the link. Please copy it manually."), "error");
      }
    }
  };

  // Clear the entire wishlist after user confirmation. The bulk clear is a
  // single state set — no per-item toasts — and the dialog message is the
  // only announcement the action needs.
  const handleClearWishlist = () => {
    triggerHaptic();
    showConfirm({
      title: t("wishlist.clearTitle", "Clear Saved Wishlist"),
      message: t("wishlist.clearMessage", "Are you sure you want to remove all saved items from your private wishlist?"),
      onConfirm: () => {
        clearWishlist();
        showToast(t("wishlist.cleared", "Wishlist cleared."), "info");
      },
    });
  };

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center font-sans select-none">
        <div className="animate-pulse font-serif text-[var(--gold)] text-sm tracking-widest uppercase flex items-center gap-2">
          <Sparkles size={16} /> {t("wishlist.loading", "Loading Private Collection...")}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] pt-24 pb-16 font-sans text-left select-none">
      <div className={PAGE_CONTAINER}>

        {/* Navigation and action controls */}
        <div className="mb-8 flex flex-wrap justify-between items-center gap-4">
          <Link
            href="/shop"
            onClick={triggerHaptic}
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[var(--gold)] hover:opacity-80 transition-opacity font-bold"
          >
            <ArrowLeft size={12} /> {t("wishlist.returnToBoutique", "Return to Boutique")}
          </Link>

          {availableWishlist.length > 0 && (
            <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={handleShareWishlist}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[9.5px] uppercase tracking-wider font-bold text-[var(--gold)] border border-[var(--gold)]/40 hover:bg-[var(--gold)]/10 rounded-xl transition-all cursor-pointer shadow-sm active:scale-95"
              >
                <Share2 size={12} /> {t("wishlist.shareButton", "Share Wishlist")}
              </button>

              <button
                type="button"
                onClick={handleClearWishlist}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[9.5px] uppercase tracking-wider font-bold text-red-500 hover:bg-red-500/10 border border-red-500/20 rounded-xl transition-all cursor-pointer active:scale-95"
              >
                <Trash2 size={12} /> {t("wishlist.clearAll", "Clear All")}
              </button>

              <button
                type="button"
                onClick={handleMoveAllToBag}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-[10px] uppercase tracking-wider font-bold bg-[var(--gold)] text-black hover:bg-white rounded-xl transition-all cursor-pointer shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)]"
              >
                <ShoppingBag size={12} /> {t("wishlist.addAllToBag", "Add All To Bag ({count})").replace("{count}", String(availableWishlist.length))}
              </button>
            </div>
          )}
        </div>

        {/* Page header with wishlist item count */}
        <div className="text-center mb-12 select-none">
          <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-bold">
            {t("wishlist.countBadge", "Private Collection ({count})").replace("{count}", String(availableWishlist.length))}
          </span>
          <h1 className="text-3xl md:text-4xl font-normal font-serif text-[var(--text)] tracking-wide">
            {t("wishlist.title", "My Saved Wishlist")}
          </h1>
          <div className="luxe-hairline w-10 mt-4 mx-auto" />
        </div>

        {/* Honest notice when the catalog no longer carries some saved items */}
        {droppedCount > 0 && (
          <p className="text-[10px] text-[var(--muted)] text-center -mt-6 mb-8 tracking-wide">
            {t("wishlist.unavailableNotice", "{count} saved item(s) no longer available and hidden from this view.")
              .replace("{count}", String(droppedCount))}
          </p>
        )}

        {/* Wishlist content */}
        {availableWishlist.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-8 shadow-sm">
            <Heart size={48} className="text-[var(--gold)] opacity-40 mb-5 animate-pulse" />
            <h2 className="font-serif text-xl text-[var(--text)] font-normal tracking-wide">
              {t("wishlist.empty.title", "Your Wishlist is Empty")}
            </h2>
            <p className="text-xs text-[var(--muted)] mt-2 max-w-sm leading-relaxed font-light">
              {t("wishlist.empty.subtitle", "Curate your private selection by adding luxury masterpieces you wish to save for later.")}
            </p>
            <Link
              href="/shop"
              onClick={triggerHaptic}
              className="mt-8 px-8 py-3.5 bg-[var(--gold)] text-black hover:bg-black hover:text-[var(--gold)] text-xs font-bold tracking-widest uppercase transition-all duration-300 rounded-xl shadow-md active:scale-95"
            >
              {t("wishlist.empty.cta", "Explore Collection")}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 w-full">
            {availableWishlist.map((product: Product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
