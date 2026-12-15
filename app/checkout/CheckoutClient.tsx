// app/checkout/CheckoutClient.tsx
//
// Client-side checkout flow controller for the storefront. Owns the live
// pricing engine (region tax/shipping, coupons, wallet credits, BNPL/EMI
// split), step navigation, and final order submission to Stripe or
// /api/orders. The step cards, payment panels and order summary are
// composed from components under app/checkout/checkout/; the shared form
// state lives in the useCheckoutStore zustand store.
// The "Split / EMI" option is enabled per-product based on each item's
// `bnplConfig`, so mixed carts may only partially qualify.

"use client";

import type { FormEvent} from "react";
import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft, ShoppingBag,
} from "lucide-react";
import { trackBeginCheckout, trackPurchase } from "@/lib/analytics";
import { generateOrderId } from "@/lib/orderId";
import { ApiError, postJson } from "@/lib/api/client";
import {
  CheckoutSessionResponseSchema,
  CouponValidationResponseSchema,
  OrderCreatedResponseSchema,
} from "@/lib/api/schemas";
import type {
  CheckoutRequest,
  CheckoutSessionResponse,
  CouponValidateRequest,
  OrderRequest,
} from "@/lib/api/schemas";
import {
  CreditCard, Smartphone,
  Landmark, Sparkles, Truck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { localizeText } from "@/lib/i18n-content";
import { useTranslation } from "@/context/LanguageContext";
import { useFeedback } from "@/context/FeedbackContext";
import { useProducts } from "@/context/ProductsContext";
import { FOCUSED_CONTAINER } from "@/components/ui/PageContainer";
import type { BnplConfig } from "@/types/ecommerce";
import type { AdminCustomGateway } from "@/types/admin";
import { calculateCartPricing } from "@/lib/cartCalculations";
import { useCheckoutStore, type CheckoutPaymentMethod } from "@/stores/useCheckoutStore";
import type { BnplCartItem, PatronAddress, PlacedOrderSummary, FreeGiftItem } from "./checkout/types";
import { buildStructuredOrderItems, buildPaymentSummaryExtra, buildCardlessWhatsAppUrl } from "./checkout/orderBuilders";
import CheckoutStepper from "./checkout/CheckoutStepper";
import ContactStep from "./checkout/ContactStep";
import ShippingStep from "./checkout/ShippingStep";
import PaymentStep from "./checkout/PaymentStep";
import OrderSummaryPanel from "./checkout/OrderSummaryPanel";
import SuccessScreen from "./checkout/SuccessScreen";

export default function CheckoutClient() {
  const searchParams = useSearchParams();
  const { cart, clearCart } = useCart();
  const { t, language } = useTranslation();
  const { showToast } = useFeedback();
  const { products, shippingZones = [], storeSettings } = useProducts();
  
  const currency = storeSettings?.currencySymbol || "$";
  const storeName = storeSettings?.storeName || "Maison";
  const whatsappNumber = storeSettings?.whatsappNumber || "";

  const {
    step, setStep,
    email, setEmail, phone, setPhone, name, setName, address, setAddress, city, setCity, postcode, setPostcode,
    selectedRegionId,
    paymentMethod, setPaymentMethod,
    senderNumber, trxId, proofImage,
    customerBankName, bankRefNo, bankSlipImage,
    selectedEmiBank, emiTenure, setEmiTenure, emiType,
    cardlessProvider, cardlessKlarnaCount, setCardlessKlarnaCount,
    cardlessAfterpayCount, setCardlessAfterpayCount,
    activeGateways, setActiveGateways, selectedGatewayId, setSelectedGatewayId,
    resetCheckoutForm,
    couponInput, appliedDiscount, setAppliedDiscount,
    setAppliedCouponLabel, setUserWalletBalance,
    useWalletCredits, userWalletBalance,
  } = useCheckoutStore();

  const [mounted, setMounted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<PlacedOrderSummary | null>(null);
  const [hasPatronSession, setHasPatronSession] = useState(true);
  // begin_checkout is a session-level conversion signal — it must fire once,
  // not again on every step 2→3 re-entry.
  const beginCheckoutFiredRef = useRef(false);

  // Short vibration on supported mobile browsers; silently no-ops elsewhere.
  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try { navigator.vibrate(15); } catch {}
    }
  }, []);

  // Live pricing summary — recomputed when the cart, region, coupons, or
  // wallet credits change. Custom monogram/MTM fees come from store settings.
  const pricingSummary = useMemo(() => {
    return calculateCartPricing({
      cart,
      products,
      cartProgressBarConfig: storeSettings?.cartProgressBarConfig,
      selectedRegionId,
      shippingZones,
      appliedDiscount,
      useWalletCredits,
      userWalletBalance,
      monogramFee: Number(storeSettings?.monogramFee ?? 15),
      mtmPercent: Number(storeSettings?.mtmPercent ?? 25),
    });
  }, [cart, products, storeSettings, selectedRegionId, shippingZones, appliedDiscount, useWalletCredits, userWalletBalance]);

  // Splits the cart into BNPL-eligible and ineligible buckets, then derives
  // the tenures and installment counts that apply to *all* eligible items
  // (intersection of per-product configs).
  const bnplCartAnalysis = useMemo(() => {
    if (!cart || cart.length === 0 || !products || products.length === 0) {
      return {
        isEligible: false,
        isMixed: false,
        eligibleItems: [],
        ineligibleItems: [],
        eligibleAmount: 0,
        ineligibleAmount: 0,
        commonEmiTenures: [6],
        adminKlarnaCount: 4,
        adminAfterpayCount: 3,
        hasKlarna: true,
        hasAfterpay: true,
        hasEmi: true,
      };
    }

    const eligibleItems: BnplCartItem[] = [];
    const ineligibleItems: BnplCartItem[] = [];
    let eligibleAmount = 0;
    let ineligibleAmount = 0;
    const emiTenureSets: number[][] = [];
    let dynamicKlarnaCount = 4;
    let dynamicAfterpayCount = 3;
    let anyKlarna = false;
    let anyAfterpay = false;
    let anyEmi = false;

    cart.forEach((item) => {
      const prod = products.find((p) => p.id === item.id);
      const itemTotal = item.price * item.quantity;

      let bConfig: BnplConfig | null = null;
      if (prod?.bnplConfig) {
        try {
          bConfig = typeof prod.bnplConfig === "string" ? JSON.parse(prod.bnplConfig) : prod.bnplConfig;
        } catch {
          bConfig = prod.bnplConfig;
        }
      }

      const hasBnpl =
        bConfig?.enabled === true &&
        (bConfig?.enableEmi !== false || bConfig?.enableKlarna !== false || bConfig?.enableAfterpay !== false);

      if (hasBnpl) {
        eligibleItems.push({ ...item, product: prod });
        eligibleAmount += itemTotal;

        if (bConfig?.enableEmi !== false) {
          anyEmi = true;
          const tenures = Array.isArray(bConfig?.emiTenures) && bConfig.emiTenures.length > 0
            ? bConfig.emiTenures
            : [3, 6, 12, 24];
          emiTenureSets.push(tenures);
        }
        if (bConfig?.enableKlarna !== false) {
          anyKlarna = true;
          if (bConfig?.klarnaInstallments) dynamicKlarnaCount = Number(bConfig.klarnaInstallments);
        }
        if (bConfig?.enableAfterpay !== false) {
          anyAfterpay = true;
          if (bConfig?.afterpayInstallments) dynamicAfterpayCount = Number(bConfig.afterpayInstallments);
        }
      } else {
        ineligibleItems.push({ ...item, product: prod });
        ineligibleAmount += itemTotal;
      }
    });

    // Common tenures = intersection across all eligible products. Falls back
    // to the first product's list if there's no overlap.
    let commonEmiTenures: number[] = [6];
    if (emiTenureSets.length > 0) {
      commonEmiTenures = emiTenureSets.reduce((a, b) => a.filter((c) => b.includes(c)));
      if (commonEmiTenures.length === 0) commonEmiTenures = emiTenureSets[0] || [6];
    }

    return {
      isEligible: eligibleItems.length > 0,
      isMixed: eligibleItems.length > 0 && ineligibleItems.length > 0,
      eligibleItems,
      ineligibleItems,
      eligibleAmount,
      ineligibleAmount,
      commonEmiTenures: commonEmiTenures.sort((a, b) => a - b),
      adminKlarnaCount: dynamicKlarnaCount,
      adminAfterpayCount: dynamicAfterpayCount,
      hasKlarna: anyKlarna,
      hasAfterpay: anyAfterpay,
      hasEmi: anyEmi,
    };
  }, [cart, products]);

  const isBnplEligible = bnplCartAnalysis.isEligible;
  const availableEmiTenures = bnplCartAnalysis.commonEmiTenures;

  // Payment options visible to the user, filtered by admin toggles in store
  // settings and by BNPL eligibility.
  const availablePaymentOptions = useMemo(() => {
    const options: { value: CheckoutPaymentMethod; icon: LucideIcon; label: string }[] = [];

    // Card & online gateway (Stripe).
    if (storeSettings?.enableOnlinePayment !== false) {
      options.push({
        value: "card",
        icon: CreditCard,
        label: localizeText(
          storeSettings,
          language,
          "onlinePaymentTitle",
          storeSettings?.onlinePaymentTitle || t("checkout.methodCard", "Card & Online Pay")
        ),
      });
    }

    // Mobile banking gateways (bKash / Nagad / etc.).
    if (storeSettings?.enableMfs !== false && activeGateways.length > 0) {
      options.push({ value: "mfs", icon: Smartphone, label: t("checkout.methodMfs", "Mobile Pay") });
    }

    if (storeSettings?.enableBankWire !== false) {
      options.push({ value: "bank", icon: Landmark, label: t("checkout.methodBank", "Bank Wire") });
    }

    if (storeSettings?.enableCod !== false) {
      options.push({ value: "cod", icon: Truck, label: t("checkout.methodCod", "On Delivery") });
    }

    if (isBnplEligible) {
      options.push({ value: "bnpl", icon: Sparkles, label: t("checkout.methodBnpl", "Split / EMI") });
    }

    return options;
  }, [storeSettings, activeGateways, isBnplEligible, t, language]);

  // If the currently selected method was hidden (e.g. BNPL no longer
  // eligible), fall back to the first available option.
  useEffect(() => {
    if (availablePaymentOptions.length > 0) {
      const isSelectedAvailable = availablePaymentOptions.some((opt) => opt.value === paymentMethod);
      if (!isSelectedAvailable) {
        setPaymentMethod(availablePaymentOptions[0].value);
      }
    }
  }, [availablePaymentOptions, paymentMethod, setPaymentMethod]);

  // Snap the MFS gateway selection when the admin removes the active one —
  // the panel must never render a ghost selection.
  useEffect(() => {
    if (activeGateways.length > 0 && !activeGateways.some((g) => g.id === selectedGatewayId)) {
      setSelectedGatewayId(activeGateways[0].id);
    }
  }, [activeGateways, selectedGatewayId, setSelectedGatewayId]);

  // Cardless split math. Coupons/wallet savings are distributed across
  // eligible and ineligible items proportionally, so each installment
  // reflects the *net* amount the customer actually owes.
  const cardlessSplitMath = useMemo(() => {
    const isKlarna = cardlessProvider === "klarna";
    const rawCount = isKlarna ? cardlessKlarnaCount : cardlessAfterpayCount;
    const totalInstallmentsCount = Math.max(1, Number(rawCount) || 1);

    const grossSubtotal = Math.max(1, pricingSummary.originalGrossTotal || 1);
    const netPayable = Math.max(0, pricingSummary.totalAmount || 0);

    // Effective discount factor — 1.0 means no offers applied.
    const discountRatio = Math.max(0, Math.min(1, netPayable / grossSubtotal));

    const effectiveEligibleTotal = Number((bnplCartAnalysis.eligibleAmount * discountRatio).toFixed(2));
    const effectiveIneligibleTotal = Number((bnplCartAnalysis.ineligibleAmount * discountRatio).toFixed(2));

    const eligiblePerInstallment = Number((effectiveEligibleTotal / totalInstallmentsCount).toFixed(2));

    const remainingInstallmentsCount = Math.max(1, totalInstallmentsCount - 1);
    const totalFutureDeferredAmount = Number((eligiblePerInstallment * remainingInstallmentsCount).toFixed(2));

    // Down payment = first installment + ineligible items + all fees.
    const downPaymentToday = Math.max(0, Number((netPayable - totalFutureDeferredAmount).toFixed(2)));

    const getFutureDueDate = (termIndex: number) => {
      const d = new Date();
      if (isKlarna) {
        d.setDate(d.getDate() + termIndex * 14);
      } else {
        d.setMonth(d.getMonth() + termIndex);
      }
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    };

    return {
      isKlarna,
      totalInstallmentsCount,
      eligibleAmount: effectiveEligibleTotal,
      ineligibleAmount: effectiveIneligibleTotal,
      isMixed: bnplCartAnalysis.isMixed,
      eligiblePerInstallment,
      remainingInstallmentsCount,
      totalFutureDeferredAmount,
      downPaymentToday,
      getFutureDueDate,
    };
  }, [
    cardlessProvider,
    cardlessKlarnaCount,
    cardlessAfterpayCount,
    bnplCartAnalysis,
    pricingSummary,
  ]);

  // Free gift unlocks once gross subtotal crosses the Tier-3 threshold
  // configured in `cartProgressBarConfig`.
  const freeGiftItem = useMemo((): FreeGiftItem | null => {
    const rawConfig = storeSettings?.cartProgressBarConfig;
    if (!rawConfig) return null;
    try {
      const pb = typeof rawConfig === "string" ? JSON.parse(rawConfig) : rawConfig;
      const rawTier3 = Number(pb.tier3);
      const tier3 = Number.isFinite(rawTier3) && rawTier3 > 0 ? rawTier3 : 500;
      const giftProductId = pb.giftProductId ? Number(pb.giftProductId) : null;

      if (giftProductId && pricingSummary.originalGrossTotal >= tier3) {
        const matchedProduct = products.find((p) => p.id === giftProductId);
        if (matchedProduct) {
          return {
            product: matchedProduct,
            id: matchedProduct.id,
            title: matchedProduct.title,
            image: matchedProduct.image,
            price: 0,
            originalPrice: matchedProduct.price,
          };
        }
      }
    } catch (e) {
      console.warn("[Checkout] Error resolving free gift:", e);
    }
    return null;
  }, [storeSettings?.cartProgressBarConfig, pricingSummary.originalGrossTotal, products]);

  // Keep the Klarna/Afterpay installment counts and the selected tenure in
  // sync with whatever the cart analysis says is actually valid.
  useEffect(() => {
    if (bnplCartAnalysis.adminKlarnaCount) {
      setCardlessKlarnaCount(bnplCartAnalysis.adminKlarnaCount);
    }
    if (bnplCartAnalysis.adminAfterpayCount) {
      setCardlessAfterpayCount(bnplCartAnalysis.adminAfterpayCount);
    }
    if (availableEmiTenures.length > 0 && !availableEmiTenures.includes(emiTenure)) {
      setEmiTenure(availableEmiTenures[0]);
    }
  }, [bnplCartAnalysis, availableEmiTenures, emiTenure, setCardlessKlarnaCount, setCardlessAfterpayCount, setEmiTenure]);

  // On mount: handle Stripe return (`?success=true`), clear the cart if the
  // payment succeeded, and pre-fill the form from the patron's saved profile.
  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      window.scrollTo(0, 0);
    }

    if (searchParams.get("success") === "true") {
      setIsSuccess(true);
      // Clear the cart through the context so both the in-memory state and
      // the storage sync stay consistent — removing the storage key alone
      // leaves the stale cart in memory, which the sync effect re-saves.
      clearCart();

      // Live Stripe return: restore the snapshot persisted before the
      // redirect. `oid` is the canonical ID minted by the settlement route;
      // `sid` (webhook-settled anonymous payments) has no DB id client-side,
      // so the analytics event quotes the Stripe session id instead and the
      // generic confirmation message renders.
      resetCheckoutForm();
      const pendingRaw = sessionStorage.getItem("maison_pending_order");
      sessionStorage.removeItem("maison_pending_order");
      const settledOrderId = searchParams.get("oid");
      const stripeSessionId = searchParams.get("sid");

      if (pendingRaw) {
        try {
          const pendingSnapshot = JSON.parse(pendingRaw) as PlacedOrderSummary;
          if (settledOrderId) {
            setConfirmedOrder({ ...pendingSnapshot, orderId: settledOrderId });
          }
          trackPurchase({
            transaction_id: settledOrderId || stripeSessionId || pendingSnapshot.orderId,
            value: pendingSnapshot.totalAmount,
            tax: pendingSnapshot.taxCost,
            shipping: pendingSnapshot.shippingCost,
            currency: pendingSnapshot.currency,
            items: pendingSnapshot.items.map((i) => ({
              item_id: String(i.id),
              item_name: i.title,
              price: i.price,
              quantity: i.quantity,
            })),
          });
        } catch (err) {
          console.warn("[Checkout] Failed to restore pending order snapshot:", err);
        }
      }

      // Strip the one-shot query params so a refresh cannot re-fire the
      // purchase conversion.
      if (typeof window !== "undefined") {
        window.history.replaceState({}, "", "/checkout");
      }
    }

    const loadLiveCheckoutDetails = async () => {
      try {
        const response = await fetch("/api/patron");
        if (response.ok) {
          setHasPatronSession(true);
          const patron = await response.json();
          setEmail(patron.email || "");
          setPhone(patron.phone || "");
          setName(patron.name || "");
          if (typeof patron.balance === "number") {
            setUserWalletBalance(patron.balance);
          }

          const shippingAddr = patron.addresses?.find((a: PatronAddress) => a.type === "Shipping");
          if (shippingAddr) {
            setAddress(shippingAddr.street || "");
            setCity(shippingAddr.city || "");
            setPostcode(shippingAddr.postcode || "");
          }
        } else if (response.status === 401) {
          setHasPatronSession(false);
        }
      } catch (err) {
        console.warn("[Checkout] Failed to pre-populate patron details:", err);
      }
    };

    void loadLiveCheckoutDetails();
  }, [searchParams, setEmail, setPhone, setName, setAddress, setCity, setPostcode, setUserWalletBalance, clearCart, resetCheckoutForm]);

  // Load the admin-configured custom gateways (MFS, bank wire, etc.).
  useEffect(() => {
    fetch("/api/custom-payment-methods")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const activeOnly = data.filter((item: AdminCustomGateway) => item.enabled !== false);
          setActiveGateways(activeOnly);
          if (activeOnly.length > 0) {
            setSelectedGatewayId(activeOnly[0].id);
          }
        }
      })
      .catch((err) => console.warn("[Checkout] Failed to load payment gateways:", err));
  }, [setActiveGateways, setSelectedGatewayId]);

  // Coupons are validated server-side, since eligibility rules depend on
  // the patron's history. Requires an email so the API can identify them.
  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();

    if (!code) {
      showToast(t("checkout.toasts.couponRequired", "Please enter a promo coupon code."), "error");
      return;
    }

    if (!email.trim() || !email.includes("@")) {
      showToast(t("checkout.toasts.couponNeedsEmail", "Please enter your email address in Step 1 first to validate coupon."), "error");
      setStep(1);
      return;
    }

    triggerHaptic();

    try {
      const data = await postJson(
        "/api/coupons/validate",
        CouponValidationResponseSchema,
        {
          code,
          email: email.trim().toLowerCase(),
          subtotal: pricingSummary.finalSubtotalAfterOffers,
        } satisfies CouponValidateRequest
      );

      setAppliedDiscount(data.discountAmount);
      setAppliedCouponLabel(data.label);
      showToast(t("checkout.toasts.couponApplied", "Promo code \"{code}\" applied successfully.").replace("{code}", data.code), "success");
    } catch (err) {
      setAppliedDiscount(0);
      setAppliedCouponLabel("");
      showToast(err instanceof ApiError ? err.message : t("checkout.toasts.couponFailed", "Failed to validate coupon code."), "error");
    }
  };

  // Runs step-level validation and advances. Step 2 also fires the
  // begin_checkout analytics event.
  const handleNextStep = (current: 1 | 2) => {
    triggerHaptic();
    if (current === 1) {
      if (!email.trim() || !email.includes("@") || !email.includes(".")) {
        showToast(t("checkout.toasts.invalidEmail", "Please enter a valid email address."), "error");
        return;
      }
      if (!phone.trim()) {
        showToast(t("checkout.toasts.phoneRequired", "Please enter your contact phone number."), "error");
        return;
      }
      setStep(2);
    } else if (current === 2) {
      if (!name.trim() || !address.trim() || !selectedRegionId || !city.trim() || !postcode.trim()) {
        showToast(t("checkout.toasts.addressRequired", "Please select your Delivery Region and complete shipping address."), "error");
        return;
      }
      setStep(3);
      if (!beginCheckoutFiredRef.current) {
        beginCheckoutFiredRef.current = true;
        trackBeginCheckout(
          cart.map((i) => ({
            item_id: i.id,
            item_name: i.name,
            price: i.price,
            quantity: i.quantity,
          })),
          pricingSummary.totalAmount,
          currency
        );
      }
    }
  };

  // Accordion headers let buyers jump back to completed steps; a click on
  // an incomplete step routes to the earliest missing one with a toast
  // instead of silently doing nothing.
  const handleStepHeaderClick = (target: 1 | 2 | 3) => {
    triggerHaptic();
    if (target === 1) {
      setStep(1);
      return;
    }
    if (!email.trim() || !email.includes("@") || !email.includes(".")) {
      showToast(t("checkout.toasts.invalidEmail", "Please enter a valid email address."), "error");
      setStep(1);
      return;
    }
    if (!phone.trim()) {
      showToast(t("checkout.toasts.phoneRequired", "Please enter your contact phone number."), "error");
      setStep(1);
      return;
    }
    if (target === 2) {
      setStep(2);
      return;
    }
    if (!name.trim() || !address.trim() || !selectedRegionId || !city.trim() || !postcode.trim()) {
      showToast(t("checkout.toasts.addressRequired", "Please select your Delivery Region and complete shipping address."), "error");
      setStep(2);
      return;
    }
    setStep(3);
  };

  // Final submission. Routes to Stripe for card/auto-EMI flows; falls
  // through to /api/orders for MFS, bank wire, COD, and cardless splits.
  const handlePlaceOrder = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    triggerHaptic();

    if (!selectedRegionId) {
      showToast(t("checkout.toasts.regionRequired", "Please select your Delivery Area."), "error");
      setStep(2);
      return;
    }

    if (paymentMethod === "mfs") {
      if (!senderNumber.trim() || !trxId.trim()) {
        showToast(t("checkout.toasts.mfsRequired", "Please enter your sender account number and transaction ID."), "error");
        return;
      }
    }

    if (paymentMethod === "bank") {
      if (!customerBankName.trim() || !bankRefNo.trim()) {
        showToast(t("checkout.toasts.bankRequired", "Please enter your Bank Name and Transfer Reference Number."), "error");
        return;
      }
    }

    setIsSubmitting(true);

    // Include both regular cart lines and the unlocked free reward gift
    const structuredOrderItems = buildStructuredOrderItems(cart, freeGiftItem);

    const isCardlessSplitOrder = paymentMethod === "bnpl" && emiType === "manual_cardless";
    const generatedOrderId = generateOrderId();

    // The admin may delete a gateway between selection and submission — snap
    // to the first active one so invoice metadata never reads "N/A".
    const effectiveGatewayId = activeGateways.some((g) => g.id === selectedGatewayId)
      ? selectedGatewayId
      : activeGateways[0]?.id || "";

    // Record granular discount breakdown and payment metadata for invoice transparency
    const paymentSummaryExtra = buildPaymentSummaryExtra({
      pricingSummary,
      appliedDiscount,
      couponCode: couponInput.trim().toUpperCase(),
      paymentMethod,
      activeGateways,
      selectedGatewayId: effectiveGatewayId,
      senderNumber,
      trxId,
      proofImage,
      customerBankName,
      bankRefNo,
      bankSlipImage,
      selectedEmiBank,
      emiTenure,
      emiType,
      cardlessSplitMath,
      currency,
    });

    let regularItemsStr = cart.map((i) => `${i.name} (${i.color} · ${i.size}) × ${i.quantity}`).join(", ");
    if (freeGiftItem) {
      regularItemsStr += ` + [FREE GIFT: ${freeGiftItem.title} × 1]`;
    }
    const itemsSummary = regularItemsStr + paymentSummaryExtra;

    const orderSnapshot: PlacedOrderSummary = {
      orderId: generatedOrderId,
      customerName: name,
      customerEmail: email,
      customerPhone: phone,
      address,
      city,
      postcode,
      paymentMethod,
      isCardlessEmi: isCardlessSplitOrder,
      paymentExtraInfo: paymentSummaryExtra.trim(),
      items: [
        ...cart.map((item) => ({
          id: item.id,
          title: item.name,
          variant: item.color,
          size: item.size,
          quantity: item.quantity,
          price: item.price,
          image: item.image,
          productUrl: `/product/${item.id}`,
        })),
        ...(freeGiftItem
          ? [
              {
                id: freeGiftItem.id,
                title: freeGiftItem.title,
                variant: "Gift Edition",
                size: "Standard",
                quantity: 1,
                price: 0,
                image: freeGiftItem.image,
                productUrl: `/product/${freeGiftItem.id}`,
              },
            ]
          : []),
      ],
      subtotal: pricingSummary.finalSubtotalAfterOffers,
      taxCost: pricingSummary.taxCost,
      shippingCost: pricingSummary.shippingCost,
      discount: appliedDiscount,
      totalAmount: pricingSummary.totalAmount,
      currency,
      emiTenure,
      monthlyInstallment: paymentMethod === "bnpl" ? (pricingSummary.totalAmount / (emiTenure || 6)).toFixed(2) : "",
    };

    try {
      // Card and auto-EMI both go through Stripe; other methods fall
      // through to the standard /api/orders endpoint below.
      if (paymentMethod === "card" || (paymentMethod === "bnpl" && emiType === "auto_card")) {
        const isEmiPayment = paymentMethod === "bnpl" && emiType === "auto_card";
        const monthlyVal = (pricingSummary.totalAmount / emiTenure).toFixed(2);

        let stripeData: CheckoutSessionResponse | null = null;
        try {
          stripeData = await postJson(
            "/api/checkout/stripe",
            CheckoutSessionResponseSchema,
            {
              name,
              email,
              phone,
              address,
              city,
              postcode,
              total: pricingSummary.totalAmount,
              currencySymbol: currency,
              items: itemsSummary,
              orderItems: structuredOrderItems,
              couponCode: appliedDiscount > 0 ? couponInput.trim() : null,
              regionId: selectedRegionId,
              walletCreditsUsed: pricingSummary.walletDeduction,
              isEmi: isEmiPayment,
              emiBank: selectedEmiBank,
              emiTenure: emiTenure,
              monthlyAmount: monthlyVal,
            } satisfies CheckoutRequest
          );
        } catch (err) {
          showToast(err instanceof ApiError ? err.message : t("checkout.toasts.paymentFailed", "Payment session failed."), "error");
          setIsSubmitting(false);
          return;
        }

        // Live Stripe session — redirect the browser to the hosted page.
        if (!stripeData.isDemo) {
          // Persist the order snapshot so the success return can render the
          // real confirmation screen and fire the purchase conversion —
          // the cart is gone by then, so it cannot be recomputed.
          try {
            sessionStorage.setItem("maison_pending_order", JSON.stringify(orderSnapshot));
          } catch {}
          window.location.href = stripeData.url;
          return;
        }

        // When Stripe keys are absent, the API returns `isDemo: true`. We
        // continue below and create a sandbox order instead of dead-ending
        // the user on a broken payment screen.
        if (stripeData.isDemo) {
          showToast(t("checkout.toasts.stripeDemo", "Stripe Sandbox Demo: Placing local test order..."), "info");
          // Intentionally no return — fall through to /api/orders.
        }
      }

      try {
        // The server mints the canonical order ID — the customer-facing
        // snapshot, analytics and the WhatsApp contract must all quote
        // that same ID, not the client-side fallback.
        const createdOrder = await postJson(
          "/api/orders",
          OrderCreatedResponseSchema,
          {
            patronName: name,
            email: email,
            phone: phone,
            address: address,
            city: city,
            postcode: postcode,
            total: pricingSummary.totalAmount,
            items: itemsSummary,
            orderItems: structuredOrderItems,
            couponCode: appliedDiscount > 0 ? couponInput.trim() : null,
            regionId: selectedRegionId,
            walletCreditsUsed: pricingSummary.walletDeduction,
          } satisfies OrderRequest
        );
        const placedOrderId = typeof createdOrder.id === "string" && createdOrder.id ? createdOrder.id : generatedOrderId;
        const finalSnapshot: PlacedOrderSummary = { ...orderSnapshot, orderId: placedOrderId };
        setConfirmedOrder(finalSnapshot);

        trackPurchase({
          transaction_id: placedOrderId,
          value: pricingSummary.totalAmount,
          tax: pricingSummary.taxCost,
          shipping: pricingSummary.shippingCost,
          currency: currency,
          items: cart.map((i) => ({
            item_id: i.id,
            item_name: i.name,
            price: i.price,
            quantity: i.quantity,
          })),
        });

        // Clear the cart through the context so the in-memory state and the
        // storage sync both reset — a direct storage removal leaves the
        // stale cart in memory for the sync effect to re-save. The checkout
        // form is reset too: its details are already inside the order.
        clearCart();
        resetCheckoutForm();
        setIsSuccess(true);
        window.scrollTo(0, 0);

        // Cardless splits need a WhatsApp handshake before the plan is
        // activated, so redirect the customer to the concierge chat.
        if (isCardlessSplitOrder && whatsappNumber) {
          const waUrl = buildCardlessWhatsAppUrl(finalSnapshot, whatsappNumber, storeName, cardlessSplitMath);
          if (waUrl) {
            showToast(t("checkout.toasts.waRedirect", "Redirecting to WhatsApp for Cardless Verification..."), "info");
            setTimeout(() => {
              window.location.href = waUrl;
            }, 800);
          }
        } else {
          showToast(t("checkout.toasts.orderPlaced", "Order placed successfully!"), "success");
        }
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : t("checkout.toasts.orderFailed", "Failed to register order in database."), "error");
      }
    } catch {
      showToast(t("checkout.toasts.submitError", "An error occurred while submitting your order."), "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!mounted) return null;

  if (cart.length === 0 && !isSuccess) {
    return (
      <div className="min-h-screen bg-[var(--bg)] pt-32 pb-12 flex flex-col items-center justify-center px-4 text-center font-sans select-none">
        <ShoppingBag size={48} className="text-[var(--gold)] opacity-60 mb-6 animate-pulse" />
        <h2 className="font-serif text-2xl text-[var(--text)] font-normal tracking-wide">{t("checkout.empty.title", "Your Shopping Bag is Empty")}</h2>
        <Link href="/shop" className="mt-8 px-8 py-3.5 bg-[var(--gold)] text-black hover:bg-white text-xs font-bold tracking-widest uppercase transition-all rounded-xl shadow-md">
          {t("checkout.empty.cta", "Explore Boutique Collection")}
        </Link>
      </div>
    );
  }

  if (isSuccess) {
    const isCardless = confirmedOrder?.isCardlessEmi ?? false;
    const cardlessWaUrl = confirmedOrder && isCardless ? buildCardlessWhatsAppUrl(confirmedOrder, whatsappNumber, storeName, cardlessSplitMath) : "";

    return (
      <SuccessScreen
        confirmedOrder={confirmedOrder}
        whatsappNumber={whatsappNumber}
        cardlessWaUrl={cardlessWaUrl}
        showAccountLink={hasPatronSession}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] pt-24 pb-16 font-sans">
      {/* Deliberately narrow, conversion-focused container: same gutter scale
          as the storefront so it feels like the same brand, but a tighter
          canvas that keeps the buyer's attention on completing the order. */}
      <div className={FOCUSED_CONTAINER}>
        <div className="mb-8 text-left">
          <Link href="/shop" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[var(--gold)] hover:opacity-80 font-bold">
            <ArrowLeft size={12} /> {t("checkout.backToBoutique", "Return to Boutique")}
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 lg:gap-16 items-start">
          {/* Left column: 3-step checkout form */}
          <div className="md:col-span-7 flex flex-col gap-6 order-2 md:order-1">
            <CheckoutStepper />

            {/* Step 1 — email & phone */}
            <ContactStep handleNextStep={handleNextStep} />

            {/* Step 2 — shipping address & region */}
            <ShippingStep
              shippingZones={shippingZones}
              currency={currency}
              handleNextStep={handleNextStep}
              handleStepHeader={handleStepHeaderClick}
            />

            {/* Step 3 — payment method */}
            <div className={`bg-[var(--card-bg)] p-6 md:p-8 rounded-3xl border transition-all duration-300 mt-2 ${
              step === 3 ? "border-[var(--gold)]/60 shadow-md" : "border-[var(--border)] opacity-80"
            }`}>
              <button onClick={() => handleStepHeaderClick(3)} type="button" className="w-full flex justify-between items-center text-left focus:outline-none cursor-pointer">
                <h3 className="font-serif text-sm md:text-base text-[var(--text)] font-semibold flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${step === 3 ? "bg-[var(--gold)]" : "bg-[var(--border)]"}`} />
                  {t("checkout.step3.title", "3. Secure Payment Gateway")}
                </h3>
              </button>

              {step === 3 && (
                <PaymentStep
                  onSubmit={handlePlaceOrder}
                  isSubmitting={isSubmitting}
                  availablePaymentOptions={availablePaymentOptions}
                  isBnplEligible={isBnplEligible}
                  availableEmiTenures={availableEmiTenures}
                  cardlessSplitMath={cardlessSplitMath}
                  pricingSummary={pricingSummary}
                  currency={currency}
                  whatsappNumber={whatsappNumber}
                  triggerHaptic={triggerHaptic}
                />
              )}
            </div>
          </div>

          {/* Right column: sticky order summary */}
          <OrderSummaryPanel
            shippingZones={shippingZones}
            currency={currency}
            freeGiftItem={freeGiftItem}
            pricingSummary={pricingSummary}
            handleApplyCoupon={handleApplyCoupon}
            triggerHaptic={triggerHaptic}
          />
        </div>
      </div>
    </div>
  );
}
