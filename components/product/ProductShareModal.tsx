// components/product/ProductShareModal.tsx
// This client component renders a modal for sharing a product via social media,
// copy link, native mobile share, and QR code. It includes a QR code generator
// with a download button for PNG images, and integrates with the Web Share API
// on supported mobile devices. The modal displays product preview and provides
// quick share actions for WhatsApp, Facebook, Twitter/X, and email.

"use client";

import { useState } from "react";
import Image from "next/image";
import { X, Copy, Check, Download, Smartphone, QrCode } from "lucide-react";
import type { Product, Variant } from "@/types/ecommerce";
import { useTranslation } from "@/context/LanguageContext";
import SmartImage from "@/components/ui/SmartImage";

interface ProductShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  activeVariant: Variant;
  currency: string;
  storeName: string;
  showToast: (msg: string, type?: "success" | "error" | "info") => void;
}

export function ProductShareModal({
  isOpen,
  onClose,
  product,
  activeVariant,
  currency,
  storeName,
  showToast,
}: ProductShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const { t } = useTranslation();

  if (!isOpen) return null;

  const currentUrl = typeof window !== "undefined" ? window.location.href : "";
  const qrCodeImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(currentUrl)}`;

  // Copies the current product URL to the clipboard and shows a toast notification.
  const handleCopyLink = async () => {
    if (typeof window !== "undefined") {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      showToast(t("pdpMod.share.copiedToast", "Product link copied to clipboard!"), "success");
      setTimeout(() => setCopied(false), 2500);
    }
  };

  // Triggers the native share sheet on mobile devices using the Web Share API.
  const handleNativeShare = async () => {
    if (typeof window !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${product.title} | ${storeName}`,
          text: t("pdpMod.share.nativeShareText", 'Discover "{title}" at {storeName}.')
            .replace("{title}", product.title)
            .replace("{storeName}", storeName),
          url: currentUrl,
        });
        showToast(t("pdpMod.share.sharedToast", "Shared successfully!"), "success");
      } catch (_err) {
        // User cancelled the share dialog; we simply ignore the error.
      }
    } else {
      // Fallback to copy link if Web Share is not available.
      void handleCopyLink();
    }
  };

  // Downloads the QR code as a PNG image by fetching it from the QR server API.
  const handleDownloadQR = async () => {
    setIsDownloading(true);
    showToast(t("pdpMod.share.qrPreparingToast", "Preparing QR code image for download..."), "info");

    try {
      const response = await fetch(qrCodeImageUrl);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const anchor = document.createElement("a");
      anchor.href = blobUrl;
      anchor.download = `${product.title.toLowerCase().replace(/[^a-z0-9]/g, "-")}-qr.png`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.URL.revokeObjectURL(blobUrl);

      showToast(t("pdpMod.share.qrDownloadedToast", "QR code image downloaded successfully!"), "success");
    } catch (_err) {
      showToast(t("pdpMod.share.qrDownloadFailToast", "Failed to download QR code image."), "error");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/80 backdrop-blur-md z-[99999] flex items-center justify-center p-4 animate-fadein font-sans select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 w-full max-w-md shadow-2xl relative text-left space-y-5"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 text-[var(--muted)] hover:text-white cursor-pointer"
          aria-label={t("pdpMod.share.closeAria", "Close modal")}
        >
          <X size={18} />
        </button>

        {/* Modal header */}
        <div>
          <span className="text-[8px] uppercase tracking-[0.3em] text-[var(--gold)] font-bold block mb-1">
            {t("pdpMod.share.tag", "Social Commerce")}
          </span>
          <h3 className="font-serif text-lg font-semibold text-[var(--text)]">
            {t("pdpMod.share.title", "Share This Masterpiece")}
          </h3>
        </div>

        {/* Product preview card with image and details */}
        <div className="flex items-center gap-3.5 p-3 bg-[var(--bg)]/50 rounded-2xl border border-[var(--border)]/40">
          <div className="relative w-12 h-14 rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg)] shrink-0">
            <Image
              src={activeVariant.image}
              alt={product.title}
              fill
              className="object-cover"
              sizes="48px"
            />
          </div>
          <div className="space-y-0.5 min-w-0 text-left">
            <span className="text-[8px] uppercase tracking-wider font-bold text-[var(--gold)] block">
              {product.category}
            </span>
            <h5 className="font-serif text-xs font-bold text-[var(--text)] truncate">
              {product.title}
            </h5>
            <span className="font-serif text-xs font-bold text-[var(--text)] block">
              {currency}{product.price.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Native mobile share button (only shown when Web Share API is available) */}
        {typeof window !== "undefined" && typeof navigator.share === "function" && (
          <button
            type="button"
            onClick={handleNativeShare}
            className="w-full py-3 bg-[var(--gold)] hover:bg-white text-black font-bold text-[9.5px] uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 shadow-md active:scale-95 cursor-pointer"
          >
            <Smartphone size={14} /> {t("pdpMod.share.nativeShare", "Open Mobile Native Share Sheet")}
          </button>
        )}

        {/* Copy direct link */}
        <div className="space-y-1.5">
          <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold">
            {t("pdpMod.share.copyLinkLabel", "Copy Direct Product Link")}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={currentUrl}
              className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-[10px] font-mono text-[var(--text)] truncate focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCopyLink}
              className="px-4 py-2 bg-[var(--bg)] border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[var(--gold)] font-bold text-[9px] uppercase tracking-wider rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 active:scale-95"
            >
              {copied ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
              {copied ? t("pdpMod.share.copied", "Copied") : t("pdpMod.share.copy", "Copy")}
            </button>
          </div>
        </div>

        {/* Social share buttons for WhatsApp, Facebook, Twitter/X, and Email */}
        <div className="space-y-2 border-t border-[var(--border)]/40 pt-4">
          <span className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-2">
            {t("pdpMod.share.socialTitle", "Share via Social Networks")}
          </span>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <a
              href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                t("pdpMod.share.shareText", 'Check out "{title}" on {storeName}: {url}')
                  .replace("{title}", product.title)
                  .replace("{storeName}", storeName)
                  .replace("{url}", currentUrl)
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 bg-green-600/10 hover:bg-green-600 text-green-600 hover:text-white border border-green-600/20 rounded-xl flex items-center justify-center gap-2 font-bold text-[9px] uppercase tracking-wider transition-all"
            >
              {t("pdpMod.share.whatsapp", "WhatsApp")}
            </a>

            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 bg-blue-600/10 hover:bg-blue-600 text-blue-600 hover:text-white border border-blue-600/20 rounded-xl flex items-center justify-center gap-2 font-bold text-[9px] uppercase tracking-wider transition-all"
            >
              {t("pdpMod.share.facebook", "Facebook")}
            </a>

            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                t("pdpMod.share.tweetText", 'Check out "{title}"').replace("{title}", product.title)
              )}&url=${encodeURIComponent(currentUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 bg-sky-500/10 hover:bg-sky-500 text-sky-500 hover:text-white border border-sky-500/20 rounded-xl flex items-center justify-center gap-2 font-bold text-[9px] uppercase tracking-wider transition-all"
            >
              {t("pdpMod.share.twitter", "Twitter / X")}
            </a>

            <a
              href={`mailto:?subject=${encodeURIComponent(product.title)}&body=${encodeURIComponent(
                t("pdpMod.share.shareText", 'Check out "{title}" on {storeName}: {url}')
                  .replace("{title}", product.title)
                  .replace("{storeName}", storeName)
                  .replace("{url}", currentUrl)
              )}`}
              className="py-2.5 px-3 bg-[var(--bg)] hover:bg-[var(--gold)] text-[var(--text)] hover:text-black border border-[var(--border)] rounded-xl flex items-center justify-center gap-2 font-bold text-[9px] uppercase tracking-wider transition-all"
            >
              {t("pdpMod.share.emailLink", "Email Link")}
            </a>
          </div>
        </div>

        {/* QR Code generator with download button */}
        <div className="border-t border-[var(--border)]/40 pt-4 flex items-center justify-between gap-4">
          <div className="space-y-1 text-left">
            <span className="text-[8px] uppercase tracking-wider font-bold text-[var(--gold)] flex items-center gap-1">
              <QrCode size={10} /> {t("pdpMod.share.qrTitle", "Scan Mobile QR Code")}
            </span>
            <p className="text-[9px] text-[var(--muted)] font-light">
              {t("pdpMod.share.qrDesc", "Scan with phone camera or download PNG image for marketing cards.")}
            </p>

            <button
              type="button"
              onClick={handleDownloadQR}
              disabled={isDownloading}
              className="mt-1.5 px-3 py-1.5 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[var(--gold)] hover:bg-[var(--gold)] hover:text-black font-bold text-[8px] uppercase tracking-wider rounded-lg transition-all flex items-center gap-1 cursor-pointer active:scale-95 disabled:opacity-50"
            >
              <Download size={10} /> {isDownloading ? t("pdpMod.share.downloading", "Downloading...") : t("pdpMod.share.downloadQr", "Download QR Image")}
            </button>
          </div>

          <div className="p-1.5 bg-white rounded-xl border border-[var(--border)] shrink-0 shadow-md">
            <SmartImage
              src={qrCodeImageUrl}
              alt={t("pdpMod.share.qrAlt", "Product Page QR")}
              width={56}
              height={56}
              className="object-contain"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
