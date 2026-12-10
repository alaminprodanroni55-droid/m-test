// components/admin/order-invoice/useInvoiceData.ts
//
// Single source of truth for invoice document derivation: order line
// normalization, authoritative totals from DB columns, offer savings
// breakdown, Stripe prepayment detection, editable fields, and
// save/print handlers.

"use client";

import { useMemo, useState, useEffect } from "react";
import { useThemeSettings } from "@/context/ThemeContext";
import type { AdminOrder, OrderInvoiceModalProps, AdminShippingZone } from "@/types/admin";
import { parseOrderDetails } from "@/lib/orderParser";
import { calculateCartPricing } from "@/lib/cartCalculations";
import type { CartItem, ShippingZone } from "@/types/ecommerce";
import { DEMO_SHIPPING_ZONES } from "@/lib/demoData";
import type { OrderItemRow } from "@/components/admin/order-invoice/invoiceTypes";
import { formatPrintDate, formatScreenDateTime, getContrastingTextColor } from "@/components/admin/order-invoice/invoiceUtils";

export function useInvoiceData({
  selectedOrderDetails,
  setSelectedOrderDetails,
  products = [],
  shippingZones = [],
  storeSettings,
  setOrders,
  showToast,
}: OrderInvoiceModalProps) {

  const [docType, setDocType] = useState<"invoice" | "parcel_slip">("invoice");

  const { settings } = useThemeSettings();
  const themeColor = settings?.primaryColor || "#C5A880";
  const headerTextColor = getContrastingTextColor(themeColor);
  const currency = storeSettings?.currencySymbol || "$";

  const [isEditingInvoice, setIsEditingInvoice] = useState(false);
  const [isSavingInvoice, setIsSavingInvoice] = useState(false);
  const [proofImageModalUrl, setProofImageModalUrl] = useState<string | null>(null);

  const printDateOnly = formatPrintDate(selectedOrderDetails.date);
  const modalDateTime = formatScreenDateTime(selectedOrderDetails.date);

  const { 
    parsedList, 
    proofUrl, 
    advancePaid, 
    paymentMethodName: paymentMethodNameOnly, 
    senderInfo, 
    trxInfo, 
    bankInfo, 
    refInfo 
  } = parseOrderDetails(selectedOrderDetails.items, products);

  // Resolve itemized order lines ensuring free gift reward is included
  const structuredItems = useMemo(() => {
    let itemsList: OrderItemRow[] = [];

    if (selectedOrderDetails.orderItems) {
      try {
        const raw = typeof selectedOrderDetails.orderItems === "string"
          ? JSON.parse(selectedOrderDetails.orderItems)
          : selectedOrderDetails.orderItems;

        if (Array.isArray(raw) && raw.length > 0) {
          itemsList = raw.map((item) => ({
            id: item.id ? Number(item.id) : (item.productId ? Number(item.productId) : undefined),
            title: item.title || item.name || "Masterpiece Item",
            variant: item.color || item.variant || "Default",
            size: item.size || "Standard",
            quantity: Number(item.quantity || item.q || 1),
            isFreeGift: Boolean(item.isFreeGift || item.price === 0 || item.unitPrice === 0),
            price: Number(item.unitPrice !== undefined ? item.unitPrice : (item.price || 0)),
            image: item.image || "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300",
          })) as OrderItemRow[];
        }
      } catch (e) {
        console.warn("[OrderInvoiceModal] Failed to parse orderItems snapshot:", e);
      }
    }

    if (itemsList.length === 0) {
      itemsList = parsedList.map((item) => ({
        id: item.product?.id,
        title: item.title,
        variant: item.variant,
        size: item.size,
        quantity: item.quantity,
        isFreeGift: item.isFreeGift,
        price: item.price,
        image: item.image,
      }));
    }

    // Fallback: Check if order string contains [FREE GIFT: ...] not yet in the items list
    const giftMatch = (selectedOrderDetails.items || "").match(/\[FREE GIFT:\s*([^\]]+?)(?:\s*[×x*]\s*(\d+))?\]/i);
    const alreadyHasGift = itemsList.some((it) => it.isFreeGift);

    if (giftMatch && !alreadyHasGift) {
      const giftTitle = giftMatch[1].trim();
      const giftQty = giftMatch[2] ? parseInt(giftMatch[2], 10) : 1;
      const matchedGiftProd = products.find((p) => p.title.toLowerCase().trim() === giftTitle.toLowerCase().trim());

      itemsList.push({
        id: matchedGiftProd?.id,
        title: giftTitle,
        variant: "Gift Edition",
        size: "Standard",
        quantity: giftQty,
        isFreeGift: true,
        price: 0,
        image: matchedGiftProd?.image || "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=300",
      });
    }

    return itemsList;
  }, [selectedOrderDetails.orderItems, selectedOrderDetails.items, parsedList, products]);

  const [editName, setEditName] = useState(selectedOrderDetails.patronName);
  const [editEmail, setEditEmail] = useState(selectedOrderDetails.email);
  const [editPhone, setEditPhone] = useState(selectedOrderDetails.phone || "");
  const [editAddress, setEditAddress] = useState(selectedOrderDetails.address || "");
  const [editCity, setEditCity] = useState(selectedOrderDetails.city || "");
  const [editPostcode, setEditPostcode] = useState(selectedOrderDetails.postcode || "");
  const [editAdvance, setEditAdvance] = useState<number | "">(advancePaid);

  useEffect(() => {
    setEditName(selectedOrderDetails.patronName);
    setEditEmail(selectedOrderDetails.email);
    setEditPhone(selectedOrderDetails.phone || "");
    setEditAddress(selectedOrderDetails.address || "");
    setEditCity(selectedOrderDetails.city || "");
    setEditPostcode(selectedOrderDetails.postcode || "");
    setEditAdvance(advancePaid);
  }, [selectedOrderDetails, advancePaid]);

  // Gross items subtotal
  const rawItemsSubtotal = useMemo(() => {
    return structuredItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [structuredItems]);

  const paidTotal = Number(selectedOrderDetails.total || 0);

  // Authoritative DB values
  const dbDiscountAmount = typeof selectedOrderDetails.discountAmount === "number" ? selectedOrderDetails.discountAmount : null;
  const dbShippingCost = typeof selectedOrderDetails.shippingCost === "number" ? selectedOrderDetails.shippingCost : null;
  const dbTaxCost = typeof selectedOrderDetails.taxCost === "number" ? selectedOrderDetails.taxCost : null;
  const couponCode = selectedOrderDetails.couponCode || (selectedOrderDetails.items.match(/\[Coupon:\s*([^\]]+)\]/i)?.[1]) || null;

  // Shipping & Tax zones resolution with centralized fallback
  const matchedZone = (shippingZones?.find(
    (z: ShippingZone | AdminShippingZone) =>
      (selectedOrderDetails.city && z.regionName.toLowerCase().includes(selectedOrderDetails.city.toLowerCase())) ||
      (selectedOrderDetails.address && z.regionName.toLowerCase().includes(selectedOrderDetails.address.toLowerCase()))
  ) || shippingZones?.find((z: ShippingZone | AdminShippingZone) => z.id === "zone-default") || DEMO_SHIPPING_ZONES[0]) as ShippingZone;

  // Resolve tier1 target from storeSettings
  const tier1Target = useMemo(() => {
    if (storeSettings?.cartProgressBarConfig) {
      try {
        const pb = typeof storeSettings.cartProgressBarConfig === "string"
          ? JSON.parse(storeSettings.cartProgressBarConfig)
          : storeSettings.cartProgressBarConfig;
        return Number(pb.tier1) || 150;
      } catch {}
    }
    return 150;
  }, [storeSettings]);

  // Authoritative shipping calculation
  const finalShippingCost = dbShippingCost !== null
    ? dbShippingCost
    : (rawItemsSubtotal >= tier1Target ? 0 : matchedZone.shippingCharge);

  // Authoritative discount amount
  const finalDiscount = dbDiscountAmount !== null ? dbDiscountAmount : 0;

  // Authoritative tax cost
  const finalTax = dbTaxCost !== null
    ? dbTaxCost
    : Math.round(Math.max(0, rawItemsSubtotal - finalDiscount) * (matchedZone.taxRate / 100));

  // Parse individual discount streams from order metadata tags
  const offersBreakdown = useMemo(() => {
    const rawStr = selectedOrderDetails.items || "";

    const bundleMatch = rawStr.match(/\[BundleSavings:\s*(\d+(?:\.\d+)?)\]/i);
    const stylingMatch = rawStr.match(/\[StylingSavings:\s*(\d+(?:\.\d+)?)\]/i);
    const tier2Match = rawStr.match(/\[Tier2Savings:\s*(\d+(?:\.\d+)?)\]/i);
    const tier2PctMatch = rawStr.match(/\[Tier2DiscountPct:\s*(\d+(?:\.\d+)?)\]/i);
    const couponMatch = rawStr.match(/\[CouponSavings:\s*(\d+(?:\.\d+)?)\]/i);

    let bSavings = bundleMatch ? parseFloat(bundleMatch[1]) : 0;
    let sSavings = stylingMatch ? parseFloat(stylingMatch[1]) : 0;
    let t2Savings = tier2Match ? parseFloat(tier2Match[1]) : 0;
    let cSavings = couponMatch ? parseFloat(couponMatch[1]) : 0;
    const t2Pct = tier2PctMatch ? parseFloat(tier2PctMatch[1]) : 16;

    // Fallback if older order lacks individual tags: calculate breakdown from cart rules
    if (!bundleMatch && !stylingMatch && !tier2Match && finalDiscount > 0) {
      try {
        const calc = calculateCartPricing({
          cart: structuredItems.filter((i) => !i.isFreeGift) as unknown as CartItem[],
          products,
          cartProgressBarConfig: storeSettings?.cartProgressBarConfig,
        });

        if (calc.totalOfferSavings > 0) {
          bSavings = calc.bundleSavings;
          sSavings = calc.stylingSavings;
          t2Savings = calc.tier2Savings;
          cSavings = Math.max(0, finalDiscount - calc.totalOfferSavings);
        } else {
          cSavings = finalDiscount;
        }
      } catch {
        cSavings = finalDiscount;
      }
    }

    return {
      bundleSavings: bSavings,
      stylingSavings: sSavings,
      tier2Savings: t2Savings,
      tier2DiscountPct: t2Pct,
      couponSavings: cSavings,
    };
  }, [selectedOrderDetails.items, finalDiscount, structuredItems, products, storeSettings]);

  // Derive tax percentage with decimal precision (preserves 12.5%)
  const derivedTaxRate = useMemo(() => {
    if (matchedZone?.taxRate !== undefined && matchedZone.taxRate !== null) {
      return matchedZone.taxRate;
    }
    const netTaxableAmount = Math.max(1, rawItemsSubtotal - finalDiscount);
    if (finalTax > 0) {
      const calculated = (finalTax / netTaxableAmount) * 100;
      return Number.isInteger(calculated) ? calculated : Number(calculated.toFixed(1));
    }
    return 0;
  }, [finalTax, rawItemsSubtotal, finalDiscount, matchedZone]);

  // Authoritative Grand Total
  const grandOrderTotal = paidTotal > 0
    ? paidTotal
    : Math.max(0, rawItemsSubtotal - finalDiscount + finalShippingCost + finalTax);

  // Online Stripe prepayment detection
  const isStripePayment = useMemo(() => {
    const rawItems = (selectedOrderDetails.items || "").toLowerCase();
    const methodName = (paymentMethodNameOnly || "").toLowerCase();
    return (
      methodName.includes("stripe") ||
      rawItems.includes("payment: stripe") ||
      rawItems.includes("sessionid:") ||
      rawItems.includes("stripe 256-bit")
    );
  }, [selectedOrderDetails.items, paymentMethodNameOnly]);

  const currentAdvanceValue = useMemo(() => {
    if (isStripePayment) return grandOrderTotal;
    return typeof editAdvance === "number" ? editAdvance : advancePaid || 0;
  }, [isStripePayment, grandOrderTotal, editAdvance, advancePaid]);

  const netDueAmount = isStripePayment ? 0 : Math.max(0, grandOrderTotal - currentAdvanceValue);

  const handleSaveInvoiceEdits = async () => {
    setIsSavingInvoice(true);

    let updatedItemsStr = selectedOrderDetails.items.replace(/\[AdvancePaid:\s*\d+(?:\.\d+)?\]/gi, "").trim();
    if (currentAdvanceValue > 0) {
      updatedItemsStr += ` [AdvancePaid: ${currentAdvanceValue}]`;
    }

    try {
      const response = await fetch(`/api/orders/${selectedOrderDetails.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patronName: editName,
          email: editEmail,
          phone: editPhone,
          address: editAddress,
          city: editCity,
          postcode: editPostcode,
          items: updatedItemsStr,
        }),
      });

      if (response.ok) {
        const updated = await response.json();
        setOrders((prev: AdminOrder[]) => prev.map((o) => (o.id === selectedOrderDetails.id ? { ...o, ...updated } : o)));
        setSelectedOrderDetails({ ...selectedOrderDetails, ...updated });
        setIsEditingInvoice(false);
        showToast("Invoice information & advance payment updated successfully!", "success");
      } else {
        showToast("Failed to save changes in database.", "error");
      }
    } catch {
      showToast("Connection error.", "error");
    } finally {
      setIsSavingInvoice(false);
    }
  };

  const handlePrintInvoice = () => {
    if (typeof window === "undefined") return;

    const originalTitle = document.title;
    const cleanOrderId = (selectedOrderDetails.id || "order").replace(/[^a-zA-Z0-9_-]/g, "-");
    const safePdfFileName = `${docType === "parcel_slip" ? "ParcelSlip" : "Invoice"}-${cleanOrderId}`;

    document.title = safePdfFileName;

    setTimeout(() => {
      window.print();
    }, 150);

    const handleRestoreTitle = () => {
      document.title = originalTitle;
      window.removeEventListener("focus", handleRestoreTitle);
    };
    window.addEventListener("focus", handleRestoreTitle, { once: true });
  };
  return {
    selectedOrderDetails,
    setSelectedOrderDetails,
    storeSettings,
    products,
    docType,
    setDocType,
    themeColor,
    headerTextColor,
    currency,
    isEditingInvoice,
    setIsEditingInvoice,
    isSavingInvoice,
    proofImageModalUrl,
    setProofImageModalUrl,
    printDateOnly,
    modalDateTime,
    proofUrl,
    advancePaid,
    paymentMethodNameOnly,
    senderInfo,
    trxInfo,
    bankInfo,
    refInfo,
    structuredItems,
    editName,
    setEditName,
    editEmail,
    setEditEmail,
    editPhone,
    setEditPhone,
    editAddress,
    setEditAddress,
    editCity,
    setEditCity,
    editPostcode,
    setEditPostcode,
    editAdvance,
    setEditAdvance,
    handleSaveInvoiceEdits,
    rawItemsSubtotal,
    couponCode,
    finalShippingCost,
    finalDiscount,
    finalTax,
    offersBreakdown,
    derivedTaxRate,
    grandOrderTotal,
    isStripePayment,
    currentAdvanceValue,
    netDueAmount,
    handlePrintInvoice,
  };
}

export type InvoiceData = ReturnType<typeof useInvoiceData>;
