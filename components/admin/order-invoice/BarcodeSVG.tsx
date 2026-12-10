// components/admin/order-invoice/BarcodeSVG.tsx
//
// Deterministic decorative barcode rendered as inline SVG.

"use client";

import { useMemo } from "react";

export function BarcodeSVG({ code }: { code: string }) {
  const bars = useMemo(() => {
    const cleanCode = (code || "MS00000").replace(/[^a-zA-Z0-9]/g, "");
    const pattern: number[] = [2, 1, 1, 3, 1, 2];
    for (let i = 0; i < cleanCode.length; i++) {
      const charCode = cleanCode.charCodeAt(i);
      pattern.push((charCode % 3) + 1);
      pattern.push(((charCode * 7) % 3) + 1);
      pattern.push(((charCode * 13) % 2) + 1);
    }
    pattern.push(2, 3, 1, 2);
    return pattern;
  }, [code]);

  let currentX = 0;
  return (
    <svg viewBox="0 0 220 45" width="160" height="36" className="h-8 sm:h-9 w-auto block">
      {bars.map((width, idx) => {
        const x = currentX;
        currentX += width * 2;
        if (idx % 2 === 0) {
          return <rect key={idx} x={x} y="0" width={width * 1.8} height="45" fill="#000000" />;
        }
        return null;
      })}
    </svg>
  );
}
