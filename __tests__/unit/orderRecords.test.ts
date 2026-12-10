// __tests__/unit/orderRecords.test.ts
import {
  buildOrderItemRecords,
  buildPaymentRecord,
  extractPaymentMethodName,
} from "@/lib/orderRecords";

describe("buildOrderItemRecords", () => {
  const baseLine = {
    id: 7,
    title: "Silk Scarf",
    color: "Ivory",
    size: "One Size",
    quantity: 2,
    unitPrice: 45,
    totalPrice: 90,
    image: "https://example.com/scarf.webp",
    sku: "SCF-001",
  };

  it("maps every invoice field into a normalized ledger record", () => {
    const [record] = buildOrderItemRecords("MS-00001-100", [baseLine]);
    expect(record).toEqual({
      orderId: "MS-00001-100",
      productId: 7,
      title: "Silk Scarf",
      color: "Ivory",
      size: "One Size",
      quantity: 2,
      unitPrice: 45,
      totalPrice: 90,
      image: "https://example.com/scarf.webp",
      sku: "SCF-001",
      isFreeGift: false,
    });
  });

  it("applies defaults for missing color, size, image, sku, and gift flag", () => {
    const [record] = buildOrderItemRecords("MS-00001-100", [
      {
        id: 3,
        title: "Gift Wrap",
        color: "",
        size: "",
        quantity: 1,
        unitPrice: 0,
        totalPrice: 0,
        isFreeGift: true,
      },
    ]);
    expect(record.color).toBe("Default");
    expect(record.size).toBe("Standard");
    expect(record.image).toBeNull();
    expect(record.sku).toBeNull();
    expect(record.isFreeGift).toBe(true);
  });

  it("maps an empty item list to an empty record array", () => {
    expect(buildOrderItemRecords("MS-1", [])).toEqual([]);
  });
});

describe("buildPaymentRecord", () => {
  it("builds a settled Stripe payment with session id and paid timestamp", () => {
    const paidAt = new Date("2026-01-01T00:00:00Z");
    const record = buildPaymentRecord({
      orderId: "MS-00001-100",
      method: "Stripe 256-Bit SSL Checkout",
      provider: "Stripe",
      status: "Paid",
      amount: 220,
      stripeSessionId: "cs_test_123",
      walletApplied: 15,
      paidAt,
    });
    expect(record).toMatchObject({
      orderId: "MS-00001-100",
      method: "Stripe 256-Bit SSL Checkout",
      provider: "Stripe",
      status: "Paid",
      amount: 220,
      currency: "usd",
      stripeSessionId: "cs_test_123",
      walletApplied: 15,
      paidAt,
    });
  });

  it("defaults a manual payment to Ordered with no paidAt or session", () => {
    const record = buildPaymentRecord({
      orderId: "MS-00001-101",
      method: "Bank Wire",
      amount: 310,
    });
    expect(record.provider).toBe("Manual");
    expect(record.status).toBe("Ordered");
    expect(record.paidAt).toBeNull();
    expect(record.stripeSessionId).toBeNull();
    expect(record.walletApplied).toBe(0);
  });

  it("falls back to Standard Checkout when the method is missing", () => {
    const record = buildPaymentRecord({ orderId: "MS-1", method: "", amount: 10 });
    expect(record.method).toBe("Standard Checkout");
  });
});

describe("extractPaymentMethodName", () => {
  it("extracts the method before the first pipe separator", () => {
    const items =
      'Cashmere Gloves (Black · L) × 1 [Payment: Bank Wire | Bank: City Bank | Ref: TX999]';
    expect(extractPaymentMethodName(items)).toBe("Bank Wire");
  });

  it("extracts a method with no metadata separators", () => {
    expect(extractPaymentMethodName('"Silk Scarf" × 1 [Payment: bKash]')).toBe("bKash");
  });

  it("falls back to Standard Checkout when no payment marker exists", () => {
    expect(extractPaymentMethodName('"Silk Scarf" × 1')).toBe("Standard Checkout");
  });

  it("is case-insensitive on the marker and trims whitespace", () => {
    expect(extractPaymentMethodName("x × 1 [payment:   Card EMI | Tenure: 6 ]")).toBe("Card EMI");
  });
});
