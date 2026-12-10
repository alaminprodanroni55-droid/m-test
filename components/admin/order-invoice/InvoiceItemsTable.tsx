// components/admin/order-invoice/InvoiceItemsTable.tsx
//
// Itemized order table with variant photo resolution and product links.

"use client";

import type { InvoiceData } from "@/components/admin/order-invoice/useInvoiceData";

export const InvoiceItemsTable = ({ data }: { data: InvoiceData }) => {
  const {
    structuredItems,
    products,
    currency,
    themeColor,
    headerTextColor,
  } = data;

  return (
    <>
          {/* Historical Itemized Table with Clickable Variant Photos */}
          <div className="overflow-x-auto border border-slate-200 rounded-2xl no-scrollbar">
            <table className="w-full text-left border-collapse text-[10px] sm:text-xs">
              <thead>
                <tr 
                  style={{ backgroundColor: themeColor, color: headerTextColor }}
                  className="font-bold text-[8.5px] sm:text-[9px] uppercase tracking-wider"
                >
                  <th className="py-2.5 px-1.5 sm:px-3 w-6 sm:w-8 text-center">#</th>
                  <th className="py-2.5 px-1.5 sm:px-3 w-10 sm:w-14 text-center">IMAGE</th>
                  <th className="py-2.5 px-1.5 sm:px-3">ITEM DESCRIPTION</th>
                  <th className="py-2.5 px-3 text-center w-8 sm:w-12">QTY</th>
                  <th className="py-2.5 px-1.5 sm:px-3 text-right w-14 sm:w-20">PRICE</th>
                  <th className="py-2.5 px-1.5 sm:px-3 text-right w-14 sm:w-20">TOTAL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-sans">
                {structuredItems.map((item, idx) => {
                  // Type-safe lookup for product matching by id or sanitized title
                  const matchedProduct = products.find(
                    (p) =>
                      (item.id !== undefined && p.id === item.id) ||
                      p.title.toLowerCase().trim() === item.title.toLowerCase().trim()
                  );

                  let resolvedImage = item.image;
                  if (matchedProduct && matchedProduct.variants) {
                    const variantsList =
                      typeof matchedProduct.variants === "string"
                        ? JSON.parse(matchedProduct.variants)
                        : matchedProduct.variants;

                    if (Array.isArray(variantsList)) {
                      const targetColor = (item.variant || "").trim().toLowerCase();
                      const matchedVariant = variantsList.find(
                        (v: { color?: string; image?: string }) =>
                          (v.color || "").trim().toLowerCase() === targetColor ||
                          targetColor.includes((v.color || "").trim().toLowerCase())
                      );
                      if (matchedVariant?.image) {
                        resolvedImage = matchedVariant.image;
                      }
                    }
                  }

                  const productUrl = matchedProduct
                    ? `/product/${matchedProduct.id}`
                    : item.id !== undefined
                    ? `/product/${item.id}`
                    : "#";

                  return (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="py-2 sm:py-3 px-1.5 sm:px-3 text-center text-slate-400 font-mono font-bold">
                        {idx + 1}
                      </td>
                      <td className="py-2 sm:py-3 px-1.5 sm:px-3 text-center">
                        <a
                          href={productUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block hover:opacity-80 transition-opacity cursor-pointer group/itemimg"
                          title="Click to view product page in new tab"
                        >
                          <div className="relative w-8 h-10 sm:w-10 sm:h-12 rounded-lg overflow-hidden border border-slate-200 group-hover/itemimg:border-amber-500 bg-slate-100 mx-auto shadow-xs">
                            <img loading="lazy" decoding="async"
                              src={resolvedImage}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </a>
                      </td>
                      <td className="py-2 sm:py-3 px-1.5 sm:px-3 text-left">
                        <h5 className="font-bold text-[10px] sm:text-xs text-slate-800 leading-snug">
                          {item.title}
                        </h5>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[7.5px] sm:text-[8px] font-bold text-slate-500 uppercase font-mono">
                            {item.variant} {item.size && item.size !== "Standard" ? `/ ${item.size}` : ""}
                          </span>
                          {item.isFreeGift && (
                            <span className="text-[7.5px] sm:text-[8px] font-extrabold text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded border border-emerald-200">
                              🎁 FREE GIFT
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2 sm:py-3 px-1.5 sm:px-3 text-center font-mono font-bold text-slate-700">
                        {item.quantity}
                      </td>
                      <td className="py-2 sm:py-3 px-1.5 sm:px-3 text-right font-mono text-slate-700 whitespace-nowrap">
                        {item.isFreeGift ? `${currency}0` : `${currency}${item.price.toLocaleString()}`}
                      </td>
                      <td className="py-2 sm:py-3 px-1.5 sm:px-3 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                        {item.isFreeGift ? "FREE" : `${currency}${(item.price * item.quantity).toLocaleString()}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
    </>
  );
};
