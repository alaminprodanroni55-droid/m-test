// hooks/useQrDataUrl.ts
// Generates a QR code data URL entirely on-device with the bundled `qrcode`
// package — no third-party QR API round-trip, so codes render (and download)
// even when external services are blocked. Regenerates when the value changes
// and reports failures so callers can show a graceful fallback.

"use client";

import { useEffect, useState } from "react";

export function useQrDataUrl(value: string | null) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!value) {
      setDataUrl(null);
      setError(false);
      return;
    }

    let cancelled = false;
    setDataUrl(null);
    setError(false);

    (async () => {
      try {
        const QRCode = await import("qrcode");
        const url = await QRCode.toDataURL(value, {
          width: 512,
          margin: 1,
          errorCorrectionLevel: "M",
        });
        if (!cancelled) setDataUrl(url);
      } catch {
        if (!cancelled) setError(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [value]);

  return { dataUrl, error };
}
