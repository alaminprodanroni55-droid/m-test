// app/checkout/checkout/orderBuilders.ts
// Pure helpers used by the checkout submission flow: structured order items
// (cart lines + unlocked free gift), the granular payment metadata string,
// and the WhatsApp deep link for cardless installment confirmation.

import type { PlacedOrderSummary, CardlessSplitMath } from "./types";

interface CartLine {
  id: number;
  quantity: number;
  color?: string;
  size?: string;
  promoType?: string;
}

export interface StructuredOrderItem {
  id: number;
  quantity: number;
  color: string;
  size: string;
  promoType: string;
  isFreeGift: boolean;
}

export function buildStructuredOrderItems(cart: CartLine[], freeGiftItem: { id: number } | null): StructuredOrderItem[] {
  return [
    ...cart.map((i) => ({
      id: i.id,
      quantity: i.quantity,
      color: i.color || "Default",
      size: i.size || "Standard",
      promoType: i.promoType || "standard",
      isFreeGift: false,
    })),
    ...(freeGiftItem
      ? [
          {
            id: freeGiftItem.id,
            quantity: 1,
            color: "Gift Edition",
            size: "Standard",
            promoType: "standard" as const,
            isFreeGift: true,
          },
        ]
      : []),
  ];
}

export interface PaymentSummaryExtraInput {
  pricingSummary: {
    bundleSavings: number;
    stylingSavings: number;
    tier2Savings: number;
    tier2DiscountPct: number;
    walletDeduction: number;
    totalAmount: number;
  };
  appliedDiscount: number;
  couponCode: string;
  paymentMethod: string;
  activeGateways: { id: string; name: string; accountInfo?: string }[];
  selectedGatewayId: string;
  senderNumber: string;
  trxId: string;
  proofImage: string;
  customerBankName: string;
  bankRefNo: string;
  bankSlipImage: string;
  selectedEmiBank: string;
  emiTenure: number;
  emiType: "auto_card" | "manual_cardless";
  cardlessSplitMath: CardlessSplitMath;
  currency: string;
}

export function buildPaymentSummaryExtra(input: PaymentSummaryExtraInput): string {
  const {
    pricingSummary,
    appliedDiscount,
    couponCode,
    paymentMethod,
    activeGateways,
    selectedGatewayId,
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
  } = input;

  let paymentSummaryExtra = "";

  if (pricingSummary.bundleSavings > 0) {
    paymentSummaryExtra += ` [BundleSavings: ${pricingSummary.bundleSavings}]`;
  }
  if (pricingSummary.stylingSavings > 0) {
    paymentSummaryExtra += ` [StylingSavings: ${pricingSummary.stylingSavings}]`;
  }
  if (pricingSummary.tier2Savings > 0) {
    paymentSummaryExtra += ` [Tier2Savings: ${pricingSummary.tier2Savings}] [Tier2DiscountPct: ${pricingSummary.tier2DiscountPct}]`;
  }
  if (appliedDiscount > 0) {
    paymentSummaryExtra += ` [CouponSavings: ${appliedDiscount}] [CouponCode: ${couponCode}]`;
  }

  if (paymentMethod === "mfs") {
    const activeGw = activeGateways.find((g) => g.id === selectedGatewayId) || activeGateways[0];
    const gwName = activeGw ? activeGw.name : "Mobile Banking";
    const gwAccount = activeGw ? activeGw.accountInfo : "N/A";
    paymentSummaryExtra += ` [Payment: ${gwName} | Account: ${gwAccount} | Sender: ${senderNumber} | TrxID: ${trxId}${proofImage ? ` | ProofImage: ${proofImage}` : ""}]`;
  } else if (paymentMethod === "bank") {
    paymentSummaryExtra += ` [Payment: Bank Wire | Bank: ${customerBankName} | Ref: ${bankRefNo}${bankSlipImage ? ` | SlipImage: ${bankSlipImage}` : ""}]`;
  } else if (paymentMethod === "bnpl") {
    if (emiType === "auto_card") {
      paymentSummaryExtra += ` [Payment: BANK CARD EMI | Bank: ${selectedEmiBank} | Tenure: ${emiTenure} Months | Monthly: ${currency}${(pricingSummary.totalAmount / emiTenure).toFixed(2)}]`;
    } else {
      const { isKlarna, totalInstallmentsCount, downPaymentToday, eligiblePerInstallment } = cardlessSplitMath;
      paymentSummaryExtra += ` [Payment: CARDLESS ${isKlarna ? "KLARNA" : "AFTERPAY"} SMART SPLIT | Down Payment Today: ${currency}${downPaymentToday.toFixed(2)} | Future: ${totalInstallmentsCount - 1} Installments of ${currency}${eligiblePerInstallment.toFixed(2)} each] [AdvancePaid: ${downPaymentToday.toFixed(2)}]`;
    }
  }

  // The cardless down payment is already net of wallet credits (it is derived
  // from the post-wallet total), so a second AdvancePaid field would be
  // contradictory — only other methods report the wallet deduction here.
  const isCardlessSplit = paymentMethod === "bnpl" && emiType === "manual_cardless";
  if (pricingSummary.walletDeduction > 0 && !isCardlessSplit) {
    paymentSummaryExtra += ` [AdvancePaid: ${pricingSummary.walletDeduction}]`;
  }

  return paymentSummaryExtra;
}

export function buildCardlessWhatsAppUrl(
  order: PlacedOrderSummary,
  targetWhatsApp: string,
  storeName: string,
  cardlessSplitMath: CardlessSplitMath
): string {
  let cleanNum = targetWhatsApp.replace(/[^0-9]/g, "");
  if (!cleanNum) return "";

  // Local "017..." style numbers become "88017...".
  if (cleanNum.startsWith("0") && cleanNum.length === 11) {
    cleanNum = `88${cleanNum}`;
  }

  const itemsText = order.items
    .map((it, idx) => `${idx + 1}. *${it.title}* (${it.variant} / ${it.size}) \u00d7 ${it.quantity} = ${order.currency}${(it.price * it.quantity).toLocaleString()}`)
    .join("\n");

  const message = 
    `\ud83d\udcf1 *CARDLESS SPLIT INSTALLMENT APPLICATION - ${storeName.toUpperCase()}*\n` +
    `-----------------------------------------\n` +
    `\ud83d\udccb *Order ID:* #${order.orderId}\n` +
    `\ud83d\udc64 *Customer Name:* ${order.customerName}\n` +
    `\ud83d\udcde *Phone:* ${order.customerPhone}\n` +
    `\ud83d\udce7 *Email:* ${order.customerEmail}\n` +
    `\ud83d\udccd *Delivery Address:* ${order.address}, ${order.city} (${order.postcode})\n\n` +
    `\ud83d\udce6 *Ordered Items:*\n${itemsText}\n\n` +
    `\ud83d\udcb0 *INSTALLMENT CONTRACT & DOWN PAYMENT:*\n` +
    `\u2022 Total Order Value: ${order.currency}${order.totalAmount.toLocaleString()}\n` +
    `\u2022 Delivery Charge: ${order.shippingCost === 0 ? "FREE" : `${order.currency}${order.shippingCost}`}\n` +
    `\u2022 VAT / Tax: +${order.currency}${order.taxCost.toLocaleString()}\n` +
    `\ud83d\udc49 *1st Payment Today (Down Payment):* *${order.currency}${cardlessSplitMath.downPaymentToday.toFixed(2)}*\n` +
    `\ud83d\udc49 *Remaining ${cardlessSplitMath.remainingInstallmentsCount} Installments:* *${order.currency}${cardlessSplitMath.eligiblePerInstallment.toFixed(2)} each* (${cardlessSplitMath.isKlarna ? "Bi-Weekly" : "Monthly"})\n\n` +
    `\ud83d\udcdd *Plan Protocol:* Cardless NID / WhatsApp Verification\n` +
    `-----------------------------------------\n` +
    `_Please verify and confirm my installment order!_`;

  return `https://api.whatsapp.com/send?phone=${cleanNum}&text=${encodeURIComponent(message)}`;
}
