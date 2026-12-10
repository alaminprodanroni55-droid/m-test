// stores/useCheckoutStore.ts
// Zustand state management for the storefront checkout flow. Holds the
// 3-step form fields (contact, shipping, payment), payment-method state
// (MFS, bank wire, BNPL/EMI), admin custom gateways, coupons and wallet
// credits. Submission UX state (mounted/isSubmitting/isSuccess) stays local
// to CheckoutClient because only it reads those values.

import { create } from "zustand";
import type { AdminCustomGateway } from "@/types/admin";

export type CheckoutPaymentMethod = "card" | "mfs" | "bank" | "cod" | "bnpl";
export type CheckoutEmiType = "auto_card" | "manual_cardless";
export type CheckoutCardlessProvider = "klarna" | "afterpay";

export interface CheckoutFormState {
  step: 1 | 2 | 3;
  setStep: (step: 1 | 2 | 3) => void;

  email: string;
  setEmail: (value: string) => void;
  phone: string;
  setPhone: (value: string) => void;
  name: string;
  setName: (value: string) => void;
  address: string;
  setAddress: (value: string) => void;
  city: string;
  setCity: (value: string) => void;
  postcode: string;
  setPostcode: (value: string) => void;

  selectedRegionId: string;
  setSelectedRegionId: (value: string) => void;

  paymentMethod: CheckoutPaymentMethod;
  setPaymentMethod: (value: CheckoutPaymentMethod) => void;

  senderNumber: string;
  setSenderNumber: (value: string) => void;
  trxId: string;
  setTrxId: (value: string) => void;
  proofImage: string;
  setProofImage: (value: string) => void;

  customerBankName: string;
  setCustomerBankName: (value: string) => void;
  bankRefNo: string;
  setBankRefNo: (value: string) => void;
  bankSlipImage: string;
  setBankSlipImage: (value: string) => void;

  selectedEmiBank: string;
  setSelectedEmiBank: (value: string) => void;
  emiTenure: number;
  setEmiTenure: (value: number) => void;
  emiType: CheckoutEmiType;
  setEmiType: (value: "auto_card" | "manual_cardless") => void;
  cardlessProvider: CheckoutCardlessProvider;
  setCardlessProvider: (value: "klarna" | "afterpay") => void;
  cardlessKlarnaCount: number;
  setCardlessKlarnaCount: (value: number) => void;
  cardlessAfterpayCount: number;
  setCardlessAfterpayCount: (value: number) => void;

  activeGateways: AdminCustomGateway[];
  setActiveGateways: (value: AdminCustomGateway[]) => void;
  selectedGatewayId: string;
  setSelectedGatewayId: (value: string) => void;

  couponInput: string;
  setCouponInput: (value: string) => void;
  appliedDiscount: number;
  setAppliedDiscount: (value: number) => void;
  appliedCouponLabel: string;
  setAppliedCouponLabel: (value: string) => void;

  useWalletCredits: boolean;
  setUseWalletCredits: (value: boolean) => void;
  userWalletBalance: number;
  setUserWalletBalance: (value: number) => void;

  resetCheckoutForm: () => void;
}

const INITIAL_STATE = {
  step: 1 as 1 | 2 | 3,
  email: "",
  phone: "",
  name: "",
  address: "",
  city: "",
  postcode: "",
  selectedRegionId: "",
  paymentMethod: "card" as CheckoutPaymentMethod,
  senderNumber: "",
  trxId: "",
  proofImage: "",
  customerBankName: "",
  bankRefNo: "",
  bankSlipImage: "",
  selectedEmiBank: "Maison Reserve Private Card",
  emiTenure: 6,
  emiType: "auto_card" as CheckoutEmiType,
  cardlessProvider: "klarna" as CheckoutCardlessProvider,
  cardlessKlarnaCount: 4,
  cardlessAfterpayCount: 3,
  activeGateways: [] as AdminCustomGateway[],
  selectedGatewayId: "",
  couponInput: "",
  appliedDiscount: 0,
  appliedCouponLabel: "",
  useWalletCredits: false,
  userWalletBalance: 0,
};

// Session-scoped persistence: an accidental refresh mid-checkout must not
// wipe the buyer's typed details (a direct cart-abandonment cause). Only
// session-scoped data fields are kept — never gateways, wallet balance or
// anything fetched — and the key dies with the browser session.
const CHECKOUT_PERSIST_KEY = "maison_checkout_form";

const PERSISTED_FIELDS = [
  "step",
  "email",
  "phone",
  "name",
  "address",
  "city",
  "postcode",
  "selectedRegionId",
  "paymentMethod",
  "senderNumber",
  "trxId",
  "proofImage",
  "customerBankName",
  "bankRefNo",
  "bankSlipImage",
  "selectedEmiBank",
  "emiTenure",
  "emiType",
  "cardlessProvider",
  "cardlessKlarnaCount",
  "cardlessAfterpayCount",
  "selectedGatewayId",
  "couponInput",
  "appliedDiscount",
  "appliedCouponLabel",
  "useWalletCredits",
] as const;

type CheckoutDataState = Omit<CheckoutFormState, `set${string}` | "resetCheckoutForm">;
type PersistedShape = Partial<Pick<CheckoutDataState, (typeof PERSISTED_FIELDS)[number]>>;

function loadPersistedCheckout(): PersistedShape {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.sessionStorage.getItem(CHECKOUT_PERSIST_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const restored: Record<string, unknown> = {};
    for (const field of PERSISTED_FIELDS) {
      if (parsed[field] !== undefined) restored[field] = parsed[field];
    }
    // Light validation so a corrupted or hand-edited key cannot break the form.
    if (restored.step !== 1 && restored.step !== 2 && restored.step !== 3) restored.step = 1;
    if (!["card", "mfs", "bank", "cod", "bnpl"].includes(String(restored.paymentMethod))) restored.paymentMethod = "card";
    if (restored.emiType !== "auto_card" && restored.emiType !== "manual_cardless") restored.emiType = "auto_card";
    if (restored.cardlessProvider !== "klarna" && restored.cardlessProvider !== "afterpay") restored.cardlessProvider = "klarna";
    if (typeof restored.emiTenure !== "number" || !Number.isFinite(restored.emiTenure)) restored.emiTenure = 6;
    if (typeof restored.appliedDiscount !== "number" || !Number.isFinite(restored.appliedDiscount)) restored.appliedDiscount = 0;
    return restored as PersistedShape;
  } catch {
    return {};
  }
}

export const useCheckoutStore = create<CheckoutFormState>((set) => ({
  ...INITIAL_STATE,
  ...loadPersistedCheckout(),

  setStep: (step) => set({ step }),
  setEmail: (email) => set({ email }),
  setPhone: (phone) => set({ phone }),
  setName: (name) => set({ name }),
  setAddress: (address) => set({ address }),
  setCity: (city) => set({ city }),
  setPostcode: (postcode) => set({ postcode }),
  setSelectedRegionId: (selectedRegionId) => set({ selectedRegionId }),
  setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
  setSenderNumber: (senderNumber) => set({ senderNumber }),
  setTrxId: (trxId) => set({ trxId }),
  setProofImage: (proofImage) => set({ proofImage }),
  setCustomerBankName: (customerBankName) => set({ customerBankName }),
  setBankRefNo: (bankRefNo) => set({ bankRefNo }),
  setBankSlipImage: (bankSlipImage) => set({ bankSlipImage }),
  setSelectedEmiBank: (selectedEmiBank) => set({ selectedEmiBank }),
  setEmiTenure: (emiTenure) => set({ emiTenure }),
  setEmiType: (emiType) => set({ emiType }),
  setCardlessProvider: (cardlessProvider) => set({ cardlessProvider }),
  setCardlessKlarnaCount: (cardlessKlarnaCount) => set({ cardlessKlarnaCount }),
  setCardlessAfterpayCount: (cardlessAfterpayCount) => set({ cardlessAfterpayCount }),
  setActiveGateways: (activeGateways) => set({ activeGateways }),
  setSelectedGatewayId: (selectedGatewayId) => set({ selectedGatewayId }),
  setCouponInput: (couponInput) => set({ couponInput }),
  setAppliedDiscount: (appliedDiscount) => set({ appliedDiscount }),
  setAppliedCouponLabel: (appliedCouponLabel) => set({ appliedCouponLabel }),
  setUseWalletCredits: (useWalletCredits) => set({ useWalletCredits }),
  setUserWalletBalance: (userWalletBalance) => set({ userWalletBalance }),

  resetCheckoutForm: () => {
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(CHECKOUT_PERSIST_KEY);
      } catch {}
    }
    set({ ...INITIAL_STATE, activeGateways: useCheckoutStore.getState().activeGateways });
  },
}));

// Keep the session mirror in sync after every state change.
if (typeof window !== "undefined") {
  useCheckoutStore.subscribe((state) => {
    try {
      const snapshot: Record<string, unknown> = {};
      for (const field of PERSISTED_FIELDS) {
        snapshot[field] = state[field];
      }
      window.sessionStorage.setItem(CHECKOUT_PERSIST_KEY, JSON.stringify(snapshot));
    } catch {}
  });
}
