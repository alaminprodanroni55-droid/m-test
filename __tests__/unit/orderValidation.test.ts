// This suite verifies the server-side checkout critical path in
// lib/orderValidation.ts. Prisma is mocked so the full validation pipeline —
// stock verification against the SKU matrix, shipping zone resolution, coupon
// redemption rules, wallet deduction, milestone free gifts, and the final
// verified total — runs against deterministic database responses.

import { prisma } from "@/lib/prisma";
import { validateAndCalculateOrder } from "@/lib/orderValidation";
import type { Product as PrismaProduct } from "@prisma/client";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    product: { findMany: jest.fn(), findUnique: jest.fn() },
    storeSetting: { findUnique: jest.fn() },
    shippingZone: { findUnique: jest.fn(), findFirst: jest.fn() },
    coupon: { findUnique: jest.fn() },
    order: { findFirst: jest.fn() },
    user: { findFirst: jest.fn() },
  },
}));

const mockedPrisma = prisma as unknown as Record<string, Record<string, jest.Mock>>;

const dbProduct = (overrides: Partial<PrismaProduct> = {}): PrismaProduct =>
  ({
    id: 1,
    title: "Cashmere Scarf",
    price: 100,
    image: "/scarf.jpg",
    sku: "SKU-1",
    skus: null,
    variants: null,
    mtmAllowed: true,
    monogramAllowed: true,
    ...overrides,
  }) as unknown as PrismaProduct;

const expectInvalid = (
  result: { isValid: boolean; errorMessage?: string },
  message: string
) => {
  expect(result.isValid).toBe(false);
  expect(result.errorMessage).toBe(message);
  expect(result).toMatchObject({ verifiedSubtotal: 0, verifiedTotal: 0, couponDiscount: 0 });
};

describe("validateAndCalculateOrder()", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedPrisma.storeSetting.findUnique.mockResolvedValue(null);
    mockedPrisma.shippingZone.findUnique.mockResolvedValue(null);
    mockedPrisma.shippingZone.findFirst.mockResolvedValue(null);
    mockedPrisma.coupon.findUnique.mockResolvedValue(null);
    mockedPrisma.order.findFirst.mockResolvedValue(null);
    mockedPrisma.user.findFirst.mockResolvedValue(null);
  });

  test("rejects an empty cart", async () => {
    const result = await validateAndCalculateOrder({ items: [] });
    expectInvalid(result, "Order contains no items.");
    expect(mockedPrisma.product.findMany).not.toHaveBeenCalled();
  });

  test("rejects items whose product no longer exists in the catalog", async () => {
    mockedPrisma.product.findMany.mockResolvedValue([]);

    const result = await validateAndCalculateOrder({ items: [{ id: 99, quantity: 1 }] });
    expectInvalid(result, "Product with ID #99 is no longer available.");
  });

  test("rejects quantity above the matched SKU stock", async () => {
    mockedPrisma.product.findMany.mockResolvedValue([
      dbProduct({ skus: JSON.stringify([{ skuCode: "SKU-1", color: "Camel", specs: { size: "m" }, price: 100, stock: 2 }]) }),
    ]);

    const result = await validateAndCalculateOrder({
      items: [{ id: 1, quantity: 5, color: "Camel", size: "size: m" }],
    });
    expectInvalid(result, `Only 2 units available for "Cashmere Scarf".`);
  });

  test("reports out-of-stock products distinctly", async () => {
    mockedPrisma.product.findMany.mockResolvedValue([
      dbProduct({
        variants: JSON.stringify([{ color: "Camel", image: "/camel.jpg", price: 100, stock: 0 }]),
      }),
    ]);

    const result = await validateAndCalculateOrder({
      items: [{ id: 1, quantity: 1, color: "Camel" }],
    });
    expectInvalid(result, `"Cashmere Scarf" (Camel) is currently out of stock.`);
  });

  test("prices a valid order with a SKU matrix override and resolved variant image", async () => {
    mockedPrisma.product.findMany.mockResolvedValue([
      dbProduct({
        skus: JSON.stringify([{ skuCode: "SKU-1", color: "Camel", specs: { size: "m" }, price: 140, stock: 10 }]),
        variants: JSON.stringify([{ color: "Camel", image: "/camel.jpg", price: 100, stock: 5 }]),
      }),
    ]);

    const result = await validateAndCalculateOrder({
      items: [{ id: 1, quantity: 1, color: "Camel", size: "size: m" }],
    });

    expect(result.isValid).toBe(true);
    expect(result.verifiedSubtotal).toBe(140);
    expect(result.verifiedItemsList).toHaveLength(1);
    expect(result.verifiedItemsList[0]).toMatchObject({
      id: 1,
      title: "Cashmere Scarf",
      color: "Camel",
      unitPrice: 140,
      image: "/camel.jpg",
      sku: "SKU-1",
      isFreeGift: false,
    });
  });

  test("resolves shipping from a database zone and keeps charges below the free-shipping threshold", async () => {
    mockedPrisma.product.findMany.mockResolvedValue([dbProduct()]);
    mockedPrisma.shippingZone.findUnique.mockResolvedValue({ id: "zone-ny", taxRate: 8.875, shippingCharge: 10 });

    const result = await validateAndCalculateOrder({
      items: [{ id: 1, quantity: 1 }],
      regionId: "zone-ny",
    });

    expect(result.isValid).toBe(true);
    expect(result.verifiedSubtotal).toBe(100);
    expect(result.shippingCost).toBe(10); // 100 < default tier1 150
    expect(result.taxCost).toBe(9); // 8.875% of 100, rounded
    expect(result.verifiedTotal).toBe(119);
  });

  test("falls back to demo shipping zones when the id is absent from the database", async () => {
    mockedPrisma.product.findMany.mockResolvedValue([dbProduct()]);

    const result = await validateAndCalculateOrder({
      items: [{ id: 1, quantity: 1 }],
      regionId: "zone-ca",
    });

    expect(result.isValid).toBe(true);
    expect(result.shippingCost).toBe(15); // DEMO zone California
    expect(result.taxCost).toBe(7); // 7.25% of 100, rounded
    expect(result.verifiedTotal).toBe(122);
  });

  test("uses default tax and shipping charges when no region is provided", async () => {
    mockedPrisma.product.findMany.mockResolvedValue([dbProduct()]);

    const result = await validateAndCalculateOrder({ items: [{ id: 1, quantity: 1 }] });

    expect(result.isValid).toBe(true);
    expect(result.shippingCost).toBe(0);
    expect(result.taxCost).toBe(5); // falls back to the default 5% tax rate
    expect(result.verifiedTotal).toBe(105);
  });

  test("applies a percentage coupon on the post-offer subtotal", async () => {
    mockedPrisma.product.findMany.mockResolvedValue([dbProduct()]);
    mockedPrisma.coupon.findUnique.mockResolvedValue({
      id: "c1",
      code: "WELCOME10",
      discountType: "percentage",
      value: 10,
      minSubtotal: 50,
    });

    const result = await validateAndCalculateOrder({
      items: [{ id: 1, quantity: 2 }],
      couponCode: " welcome10 ",
    });

    expect(result.isValid).toBe(true);
    expect(result.couponDiscount).toBe(20);
    expect(result.discountAmount).toBe(20);
    expect(result.verifiedTotal).toBe(189); // 200 - 20 coupon + free shipping (>=150) + 5% tax on 180
  });

  test("applies the full coupon value for flat coupons without exceeding the subtotal", async () => {
    mockedPrisma.product.findMany.mockResolvedValue([dbProduct()]);
    mockedPrisma.coupon.findUnique.mockResolvedValue({
      id: "c2",
      code: "FLAT50",
      discountType: "flat",
      value: 50,
      minSubtotal: 40,
    });

    const result = await validateAndCalculateOrder({
      items: [{ id: 1, quantity: 1 }],
      couponCode: "FLAT50",
      regionId: "zone-ny",
    });

    expect(result.couponDiscount).toBe(50);
    expect(result.verifiedTotal).toBe(64); // 100 - 50 + shipping 10 + round(50 * 8.875%) = 4
  });

  test("ignores coupons below their minimum subtotal", async () => {
    mockedPrisma.product.findMany.mockResolvedValue([dbProduct()]);
    mockedPrisma.coupon.findUnique.mockResolvedValue({
      id: "c3",
      code: "HIGH500",
      discountType: "flat",
      value: 100,
      minSubtotal: 500,
    });

    const result = await validateAndCalculateOrder({
      items: [{ id: 1, quantity: 1 }],
      couponCode: "HIGH500",
    });

    expect(result.isValid).toBe(true);
    expect(result.couponDiscount).toBe(0);
    expect(result.appliedCoupon).toBeDefined();
  });

  test("blocks a one-time coupon that the account has already redeemed", async () => {
    mockedPrisma.product.findMany.mockResolvedValue([dbProduct()]);
    mockedPrisma.coupon.findUnique.mockResolvedValue({
      id: "c4",
      code: "ONETIME",
      discountType: "flat",
      value: 10,
      minSubtotal: 0,
    });
    mockedPrisma.order.findFirst.mockResolvedValue({ id: "ord-1" });

    const result = await validateAndCalculateOrder({
      items: [{ id: 1, quantity: 1 }],
      couponCode: "ONETIME",
      userEmail: "patron@maison.com",
    });

    expectInvalid(result, `Promo code "ONETIME" has already been redeemed for this account.`);
  });

  test("caps wallet deduction at the user's real balance from the database", async () => {
    mockedPrisma.product.findMany.mockResolvedValue([dbProduct()]);
    mockedPrisma.user.findFirst.mockResolvedValue({ id: "u1", balance: 30 });

    const result = await validateAndCalculateOrder({
      items: [{ id: 1, quantity: 1 }],
      walletCreditsUsed: 100,
      userEmail: "patron@maison.com",
    });

    expect(result.isValid).toBe(true);
    expect(result.walletDeduction).toBe(30);
    expect(result.verifiedTotal).toBe(75); // 105 payable - 30 credits
  });

  test("does not consult the wallet when no credits are used", async () => {
    mockedPrisma.product.findMany.mockResolvedValue([dbProduct()]);

    const result = await validateAndCalculateOrder({
      items: [{ id: 1, quantity: 1 }],
      userEmail: "patron@maison.com",
    });

    expect(result.walletDeduction).toBe(0);
    expect(mockedPrisma.user.findFirst).not.toHaveBeenCalled();
  });

  test("attaches the milestone free gift when the gross total crosses the Tier 3 threshold", async () => {
    const richProduct = dbProduct({ id: 1, price: 300 });
    mockedPrisma.product.findMany.mockResolvedValue([richProduct]);
    const giftProduct = dbProduct({ id: 9, title: "Leather Gift Card Holder", price: 80 });
    mockedPrisma.product.findUnique.mockResolvedValue(giftProduct);
    mockedPrisma.storeSetting.findUnique.mockResolvedValue({
      id: "store-config-default",
      cartProgressBarConfig: JSON.stringify({ tier1: 150, tier2: 300, tier2Discount: 10, tier3: 500, giftProductId: "9" }),
    });

    const result = await validateAndCalculateOrder({
      items: [{ id: 1, quantity: 2 }],
      regionId: "zone-ny",
    });

    expect(result.isValid).toBe(true);
    expect(result.verifiedItemsList).toHaveLength(2);
    const gift = result.verifiedItemsList[1];
    expect(gift).toMatchObject({
      id: 9,
      color: "Gift Edition",
      unitPrice: 0,
      totalPrice: 0,
      isFreeGift: true,
    });
    expect(result.shippingCost).toBe(0); // 600 >= tier1 150
  });
});
