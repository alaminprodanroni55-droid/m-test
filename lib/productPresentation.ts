// Presentation helpers for the product detail page: monogram sizing and
// placement, foil gradients and font stacks. Pure functions, no state.

import type { CSSProperties } from "react";

import type { Product } from "@/types/ecommerce";

// Shrinks the font as the string grows so long monograms stay inside the
// stamped area. `baseSize` applies up to 5 characters, then decays linearly.
export const getDynamicFontSize = (text: string, baseSize: number = 10): string => {
  const len = text.length;
  if (len <= 5) return `${baseSize}px`;
  const scaledSize = Math.max(6, baseSize - (len - 5) * 0.4);
  return `${scaledSize}px`;
};

export const getDynamicFontSizeZoom = (text: string, baseSize: number = 18): string => {
  const len = text.length;
  if (len <= 5) return `${baseSize}px`;
  const scaledSize = Math.max(12, baseSize - (len - 5) * 0.7);
  return `${scaledSize}px`;
};

// Falls back to category-specific default stamp placement when the admin
// hasn't set custom X/Y coordinates on the product.
export const getDynamicMonogramStyle = (product: Product): CSSProperties => {
  if (product.monogramX !== undefined && product.monogramY !== undefined) {
    return {
      left: `${product.monogramX}%`,
      top: `${product.monogramY}%`,
      width: `${product.monogramWidth || 30}%`,
      transform: `translate(-50%, -50%) rotate(${product.monogramRotation || 0}deg)`,
      whiteSpace: "nowrap",
      display: "flex",
      justifyContent: "center",
      alignItems: "center"
    };
  }

  switch (product.category) {
    case "Sneakers":
      return { left: "52%", top: "76%", transform: "translate(-50%, -50%) rotate(-6deg)", whiteSpace: "nowrap" };
    default:
      return { left: "50%", top: "50%", transform: "translate(-50%, -50%)", whiteSpace: "nowrap" };
  }
};

// Foil gradients combine a background-clip gradient with dual drop-shadows
// (dark top, light bottom) to fake an embossed metal look.
export const getFoilStyle = (foil: string): CSSProperties => {
  switch (foil) {
    case "silver":
      return {
        background: "linear-gradient(135deg, #FFFFFF 0%, #C0C0C0 50%, #787878 100%)",
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
        filter: "drop-shadow(0px -0.75px 0.5px rgba(0,0,0,0.9)) drop-shadow(0px 0.75px 0.5px rgba(255,255,255,0.6))",
      };
    case "rosegold":
      return {
        background: "linear-gradient(135deg, #FAD0C4 0%, #E8A598 50%, #B76E79 100%)",
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
        filter: "drop-shadow(0px -0.75px 0.5px rgba(0,0,0,0.9)) drop-shadow(0px 0.75px 0.5px rgba(255,255,255,0.4))",
      };
    case "deboss":
      return {
        color: "#1c1917",
        textShadow: "0px 1px 1px rgba(255, 255, 255, 0.25), 0px -1px 1.5px rgba(0, 0, 0, 0.9)",
      };
    case "gold":
    default:
      return {
        background: "linear-gradient(135deg, #FFE599 0%, #C5A880 50%, #91754E 100%)",
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
        filter: "drop-shadow(0px -0.75px 0.5px rgba(0,0,0,0.95)) drop-shadow(0px 0.75px 0.5px rgba(255,255,255,0.45))",
      };
  }
};

// Maps the admin-selected font key to an actual CSS stack.
export const getFontStyle = (font: string): CSSProperties => {
  switch (font) {
    case "script":
      return { fontFamily: "'Brush Script MT', 'Great Vibes', cursive", letterSpacing: "0.05em", textTransform: "none" };
    case "block":
      return { fontFamily: "'Montserrat', sans-serif", fontWeight: 900, letterSpacing: "0.25em", textTransform: "uppercase" };
    case "gothic":
      return { fontFamily: "'Courier New', monospace", fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase" };
    case "serif":
    default:
      return { fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase" };
  }
};

export const GOLD = "#C5A880";
