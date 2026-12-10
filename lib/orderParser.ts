// lib/orderParser.ts
// Parses order item strings with embedded metadata (payment info, advance
// payments, proof images) into a structured format. Resolves variant-specific
// pricing and SKU details by matching against the product catalog.

import type { Product, Variant, ProductSKU } from "@/types/ecommerce";

export interface ParsedOrderItem {
  title: string;
  variant: string;
  size: string;
  quantity: number;
  isFreeGift: boolean;
  product?: Product;
  price: number;
  image: string;
}

export interface ParsedOrderDetails {
  parsedList: ParsedOrderItem[];
  advancePaid: number;
  paymentMethodName: string;
  senderInfo: string | null;
  trxInfo: string | null;
  bankInfo: string | null;
  refInfo: string | null;
  proofUrl: string | null;
}

export function parseOrderDetails(
  itemsStr: string,
  products: Product[] = []
): ParsedOrderDetails {
  if (!itemsStr) {
    return {
      parsedList: [],
      advancePaid: 0,
      paymentMethodName: "Standard Checkout",
      senderInfo: null,
      trxInfo: null,
      bankInfo: null,
      refInfo: null,
      proofUrl: null,
    };
  }

  // Extract advance payment amount from the order string.
  const advMatch = itemsStr.match(/\[AdvancePaid:\s*(\d+(?:\.\d+)?)\]/i);
  const payMatch = itemsStr.match(/\[Payment:\s*([^\]]+)\]/i);
  const advancePaid = advMatch ? parseFloat(advMatch[1]) : 0;

  // Parse payment method and associated metadata.
  const rawPayment = payMatch ? payMatch[1] : "Standard Checkout";
  const paymentMethodName = rawPayment.split("|")[0].trim();

  const senderMatch = rawPayment.match(/Sender:\s*([^\|]+)/i);
  const senderInfo = senderMatch ? senderMatch[1].trim() : null;

  const trxMatch = rawPayment.match(/TrxID:\s*([^\|]+)/i);
  const trxInfo = trxMatch ? trxMatch[1].trim() : null;

  const bankMatch = rawPayment.match(/Bank:\s*([^\|]+)/i);
  const bankInfo = bankMatch ? bankMatch[1].trim() : null;

  const refMatch = rawPayment.match(/Ref:\s*([^\|]+)/i);
  const refInfo = refMatch ? refMatch[1].trim() : null;

  // Extract proof image URL if available.
  const proofMatch = itemsStr.match(/(?:ProofImage|SlipImage):\s*(https?:\/\/[^\s\]]+)/i);
  const proofUrl = proofMatch ? proofMatch[1].trim() : null;

  // Clean the string by removing all metadata markers.
  const cleanStr = itemsStr
    .replace(/\[Payment:[^\]]+\]/gi, "")
    .replace(/\[AdvancePaid:\s*\d+(?:\.\d+)?\]/gi, "")
    .replace(/(?:ProofImage|SlipImage):\s*https?:\/\/[^\s\]]+/gi, "")
    .trim();

  const parsedList: ParsedOrderItem[] = [];
  const parts = cleanStr.split(/\+|\s*,\s*(?![^(]*\))/);

  parts.forEach((part) => {
    const itemText = part.trim();
    if (!itemText) return;

    // Check if this item is a free gift.
    const isFreeGift = itemText.includes("FREE GIFT") || itemText.includes("Free Gift");

    // Extract quantity from the item description.
    const qtyMatch = itemText.match(/×\s*(\d+)|x\s*(\d+)|\*\s*(\d+)/i);
    const quantity = qtyMatch ? parseInt(qtyMatch[1] || qtyMatch[2] || qtyMatch[3], 10) : 1;

    // Extract variant and size from parentheses.
    const parenMatch = itemText.match(/\(([^)]+)\)/);
    let variant = "Default";
    let size = "Standard";
    if (parenMatch) {
      const details = parenMatch[1].split("·").map((s) => s.trim());
      variant = details[0] || "Default";
      size = details[1] || "Standard";
    }

    // Clean the item title by removing markers and parentheses.
    const cleanTitle = itemText
      .replace(/\[FREE GIFT:\s*/gi, "")
      .replace(/\]/g, "")
      .replace(/\([^)]*\)/g, "")
      .replace(/×\s*\d+|x\s*\d+|\*\s*\d+/gi, "")
      .trim();

    // Match the item against the product catalog.
    const matchedProduct = products.find(
      (p) =>
        p.title.toLowerCase().trim() === cleanTitle.toLowerCase() ||
        cleanTitle.toLowerCase().includes(p.title.toLowerCase()) ||
        p.title.toLowerCase().includes(cleanTitle.toLowerCase())
    );

    let basePrice = 0;
    let imgUrl = "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300";

    if (!isFreeGift && matchedProduct) {
      basePrice = matchedProduct.price;
      imgUrl = matchedProduct.image;

      // Try to resolve variant-specific pricing.
      if (matchedProduct.variants) {
        const variantsList: Variant[] = typeof matchedProduct.variants === "string"
          ? JSON.parse(matchedProduct.variants)
          : matchedProduct.variants;

        if (Array.isArray(variantsList)) {
          const matchedVar = variantsList.find(
            (v: Variant) =>
              v.color &&
              (v.color.trim().toLowerCase() === variant.trim().toLowerCase() ||
               variant.trim().toLowerCase().includes(v.color.trim().toLowerCase()) ||
               v.color.trim().toLowerCase().includes(variant.trim().toLowerCase()))
          );

          if (matchedVar) {
            if (matchedVar.price !== undefined && matchedVar.price !== null && matchedVar.price !== "") {
              basePrice = Number(matchedVar.price);
            }
            if (matchedVar.image) {
              imgUrl = matchedVar.image;
            }
          }
        }
      }

      // Try to resolve SKU-specific pricing.
      if (matchedProduct.skus) {
        const skusList: ProductSKU[] = typeof matchedProduct.skus === "string"
          ? JSON.parse(matchedProduct.skus)
          : matchedProduct.skus;

        if (Array.isArray(skusList)) {
          const matchedSku = skusList.find((s: ProductSKU) => {
            const matchColor = !s.color || s.color.trim().toLowerCase() === variant.trim().toLowerCase();
            const matchSize = s.specs && Object.values(s.specs).some(
              (val: string) => String(val).trim().toLowerCase() === size.trim().toLowerCase()
            );
            return matchColor && matchSize;
          });

          if (matchedSku && matchedSku.price) {
            basePrice = Number(matchedSku.price);
          }
        }
      }

      const lowerText = itemText.toLowerCase();
      if (lowerText.includes("bespoke fit:") && matchedProduct.mtmAllowed !== false) {
        basePrice += Math.round(basePrice * 0.25);
      }
      if (lowerText.includes("monogram:") && matchedProduct.monogramAllowed !== false) {
        basePrice += 15;
      }
    }

    parsedList.push({
      title: matchedProduct ? matchedProduct.title : cleanTitle,
      variant,
      size,
      quantity,
      isFreeGift,
      product: matchedProduct,
      price: basePrice,
      image: imgUrl,
    });
  });

  return {
    parsedList,
    advancePaid,
    paymentMethodName,
    senderInfo,
    trxInfo,
    bankInfo,
    refInfo,
    proofUrl,
  };
}
