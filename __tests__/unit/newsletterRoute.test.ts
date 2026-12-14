// __tests__/unit/newsletterRoute.test.ts
// Verifies the /api/newsletter subscribe flow: duplicate-email 409s (pre-check
// and P2002 race), the configured voucher grant, and the "no voucher" mode
// where an empty configured code succeeds without a promo code.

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
    newsletterSubscriber: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    storeSetting: {
      findUnique: jest.fn(),
    },
    coupon: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  },
}));

jest.mock("@/lib/rate-limit", () => ({
  rateLimit: jest.fn(async () => ({ success: true })),
  rateLimitResponse: jest.fn(() => null),
}));

jest.mock("@/lib/error-handler", () => ({
  handleApiError: jest.fn(() => ({
    status: 500,
    json: async () => ({ error: "handled" }),
  })),
}));

import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { POST } from "@/app/api/newsletter/route";

const prismaMock = prisma as unknown as {
  newsletterSubscriber: {
    findUnique: jest.Mock;
    create: jest.Mock;
  };
  storeSetting: { findUnique: jest.Mock };
  coupon: {
    findUnique: jest.Mock;
    create: jest.Mock;
  };
};

function postRequest(email: unknown) {
  return { json: async () => ({ email }) } as unknown as NextRequest;
}

beforeEach(() => {
  jest.clearAllMocks();
  prismaMock.newsletterSubscriber.findUnique.mockResolvedValue(null);
  prismaMock.newsletterSubscriber.create.mockResolvedValue({ id: "sub-1", email: "vip@test.com" });
  prismaMock.storeSetting.findUnique.mockResolvedValue({ id: "store-config-default" });
});

describe("POST /api/newsletter", () => {
  it("grants the configured voucher with its discount label", async () => {
    prismaMock.storeSetting.findUnique.mockResolvedValue({
      id: "store-config-default",
      newsletterCouponCode: "WELCOME10",
    });
    prismaMock.coupon.findUnique.mockResolvedValue({
      code: "WELCOME10",
      discountType: "percentage",
      value: 10,
    });

    const res = await POST(postRequest("vip@test.com"));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.promoCode).toBe("WELCOME10");
    expect(body.discountPercent).toBe("10%");
  });

  it("succeeds without a promo code when the configured code is empty", async () => {
    prismaMock.storeSetting.findUnique.mockResolvedValue({
      id: "store-config-default",
      newsletterCouponCode: "",
    });

    const res = await POST(postRequest("vip@test.com"));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.promoCode).toBeNull();
    expect(body.discountPercent).toBeNull();
    expect(prismaMock.coupon.findUnique).not.toHaveBeenCalled();
  });

  it("treats a whitespace-only configured code as no voucher", async () => {
    prismaMock.storeSetting.findUnique.mockResolvedValue({
      id: "store-config-default",
      newsletterCouponCode: "   ",
    });

    const res = await POST(postRequest("vip@test.com"));
    const body = await res.json();

    expect(body.promoCode).toBeNull();
    expect(prismaMock.coupon.findUnique).not.toHaveBeenCalled();
  });

  it("auto-creates a missing configured coupon", async () => {
    prismaMock.storeSetting.findUnique.mockResolvedValue({
      id: "store-config-default",
      newsletterCouponCode: "VIP15",
    });
    prismaMock.coupon.findUnique.mockResolvedValue(null);
    prismaMock.coupon.create.mockResolvedValue({
      code: "VIP15",
      discountType: "percentage",
      value: 10,
    });

    const res = await POST(postRequest("vip@test.com"));
    const body = await res.json();

    expect(prismaMock.coupon.create).toHaveBeenCalledWith({
      data: { code: "VIP15", discountType: "percentage", value: 10, minSubtotal: 0 },
    });
    expect(body.promoCode).toBe("VIP15");
  });

  it("returns 409 when the email is already subscribed", async () => {
    prismaMock.newsletterSubscriber.findUnique.mockResolvedValue({ id: "sub-0", email: "vip@test.com" });

    const res = await POST(postRequest("vip@test.com"));

    expect(res.status).toBe(409);
    expect(prismaMock.newsletterSubscriber.create).not.toHaveBeenCalled();
  });

  it("returns 409 when a double-submit race hits the unique constraint", async () => {
    prismaMock.newsletterSubscriber.create.mockRejectedValue({ code: "P2002" });

    const res = await POST(postRequest("vip@test.com"));

    expect(res.status).toBe(409);
  });
});
