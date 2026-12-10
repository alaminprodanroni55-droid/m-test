// components/ui/QrCodeImage.tsx
// Renders a QR code generated locally on-device (bundled `qrcode` package via
// the shared useQrDataUrl hook) — never calls a third-party QR API. Shows a
// branded pulsing placeholder while generating and a muted fallback icon if
// generation fails. Native <img> by design: a local data URL with known
// square dimensions — see CLAUDE.md storefront-image policy.

"use client";

import { QrCode } from "lucide-react";
import { useQrDataUrl } from "@/hooks/useQrDataUrl";

interface QrCodeImageProps {
  value: string | null;
  alt: string;
  className?: string;
}

export function QrCodeImage({ value, alt, className }: QrCodeImageProps) {
  const { dataUrl, error } = useQrDataUrl(value);

  if (error) {
    return (
      <div className={`flex items-center justify-center bg-stone-100 text-stone-400 ${className ?? ""}`}>
        <QrCode size={20} />
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div className={`flex items-center justify-center bg-stone-100 text-stone-300 animate-pulse ${className ?? ""}`}>
        <QrCode size={20} />
      </div>
    );
  }

  return <img src={dataUrl} alt={alt} className={className} />;
}
