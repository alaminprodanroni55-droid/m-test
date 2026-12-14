// __tests__/unit/couponValidateRoute.test.ts
// Verifies that the checkout coupon validator caps the returned discount at
// the cart subtotal so a coupon can never discount more than is owed.

jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: async () => body,
    }),
  },
}));

jest.mock("@/lib/prisma", () => ({
  prisma: {
    coupon: { findUnique: jest.fn() },
    order: { findFirst: jest.fn() },
  },
}));

jest.mock("@/lib/rate-limit", () => ({
  rateLimit: jest.fn().mockResolvedValue({ allowed: true }),
  rateLimitResponse: jest.fn().mockReturnValue(null),
}));

import { prisma } from "@/lib/prisma";

import { POST as validateCoupon } from "@/app/api/coupons/validate/route";

const prismaMock = prisma as unknown as {
  coupon: { findUnique: jest.Mock };
  order: { findFirst: jest.Mock };
};

function jsonRequest(body: unknown) {
  return { json: async () => body } as unknown as import("next/server").NextRequest;
}

beforeEach(() => {
  jest.clearAllMocks();
  prismaMock.order.findFirst.mockResolvedValue(null);
});

describe("POST /api/coupons/validate", () => {
  it("returns 404 for an unknown code", async () => {
    prismaMock.coupon.findUnique.mockResolvedValue(null);

    const res = await validateCoupon(jsonRequest({ code: "NOPE", email: "a@b.com", subtotal: 100 }));
    expect(res.status).toBe(404);
  });

  it("rejects carts below the coupon minimum subtotal", async () => {
    prismaMock.coupon.findUnique.mockResolvedValue({
      code: "BIG50",
      discountType: "flat",
      value: 50,
      minSubtotal: 200,
    });

    const res = await validateCoupon(jsonRequest({ code: "BIG50", email: "a@b.com", subtotal: 100 }));
    expect(res.status).toBe(400);
  });

  it("caps a flat discount at the cart subtotal", async () => {
    prismaMock.coupon.findUnique.mockResolvedValue({
      code: "FLAT500",
      discountType: "flat",
      value: 500,
      minSubtotal: 0,
    });

    const res = await validateCoupon(jsonRequest({ code: "FLAT500", email: "a@b.com", subtotal: 100 }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.discountAmount).toBe(100);
  });

  it("caps a percentage discount at the cart subtotal", async () => {
    prismaMock.coupon.findUnique.mockResolvedValue({
      code: "MAX",
      discountType: "percentage",
      value: 200,
      minSubtotal: 0,
    });

    const res = await validateCoupon(jsonRequest({ code: "MAX", email: "a@b.com", subtotal: 80 }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.discountAmount).toBe(80);
  });

  it("blocks reuse of the same coupon by the same email", async () => {
    prismaMock.coupon.findUnique.mockResolvedValue({
      code: "SAVE10",
      discountType: "percentage",
      value: 10,
      minSubtotal: 0,
    });
    prismaMock.order.findFirst.mockResolvedValue({ id: "order-1" });

    const res = await validateCoupon(jsonRequest({ code: "SAVE10", email: "a@b.com", subtotal: 100 }));
    expect(res.status).toBe(409);
  });
});
