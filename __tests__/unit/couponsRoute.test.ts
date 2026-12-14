// __tests__/unit/couponsRoute.test.ts
// Verifies the coupons API guards: admin-only mutations, percentage value
// capped at 100%, and PATCH validating the merged coupon instead of writing
// arbitrary unvalidated fields.

jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: async () => body,
    }),
  },
}));

jest.mock("next-auth", () => ({
  getServerSession: jest.fn(),
}));

jest.mock("@/lib/auth", () => ({
  authOptions: {},
}));

jest.mock("@/lib/prisma", () => ({
  prisma: {
    coupon: {
      findMany: jest.fn(),
      createMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

jest.mock("@/lib/seedData", () => ({
  DEFAULT_COUPONS: [],
}));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";

import { POST, PATCH, DELETE } from "@/app/api/coupons/route";

const getServerSessionMock = getServerSession as jest.Mock;
const prismaMock = prisma as unknown as {
  coupon: {
    findUnique: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
};

function adminSession() {
  return { user: { id: "admin-1", email: "admin@test.com", role: "admin" } };
}

function jsonRequest(body: unknown) {
  return { json: async () => body } as unknown as Request;
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("POST /api/coupons", () => {
  it("rejects non-admin sessions with 401", async () => {
    getServerSessionMock.mockResolvedValue({ user: { role: "customer" } });

    const res = await POST(
      jsonRequest({ code: "SAVE10", discountType: "percentage", value: 10, minSubtotal: 0 })
    );
    expect(res.status).toBe(401);
    expect(prismaMock.coupon.create).not.toHaveBeenCalled();
  });

  it("rejects percentage discounts above 100% with 400", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());

    const res = await POST(
      jsonRequest({ code: "TOOBIG", discountType: "percentage", value: 150, minSubtotal: 0 })
    );
    expect(res.status).toBe(400);
    expect(prismaMock.coupon.create).not.toHaveBeenCalled();
  });

  it("creates a valid coupon for admins", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());
    prismaMock.coupon.create.mockResolvedValue({ id: "c1", code: "SAVE10" });

    const res = await POST(
      jsonRequest({ code: "save10", discountType: "percentage", value: 10, minSubtotal: 50 })
    );
    expect(res.status).toBe(200);
    expect(prismaMock.coupon.create).toHaveBeenCalledWith({
      data: { code: "SAVE10", discountType: "percentage", value: 10, minSubtotal: 50 },
    });
  });
});

describe("PATCH /api/coupons", () => {
  it("rejects a patch without an id", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());

    const res = await PATCH(jsonRequest({ value: 10 }));
    expect(res.status).toBe(400);
  });

  it("returns 404 for an unknown coupon id", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());
    prismaMock.coupon.findUnique.mockResolvedValue(null);

    const res = await PATCH(jsonRequest({ id: "missing", value: 10 }));
    expect(res.status).toBe(404);
    expect(prismaMock.coupon.update).not.toHaveBeenCalled();
  });

  it("rejects a patch that pushes a percentage coupon above 100%", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());
    prismaMock.coupon.findUnique.mockResolvedValue({
      id: "c1",
      code: "SAVE20",
      discountType: "percentage",
      value: 20,
      minSubtotal: 0,
    });

    const res = await PATCH(jsonRequest({ id: "c1", value: 150 }));
    expect(res.status).toBe(400);
    expect(prismaMock.coupon.update).not.toHaveBeenCalled();
  });

  it("validates the merged coupon and applies a valid partial patch", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());
    prismaMock.coupon.findUnique.mockResolvedValue({
      id: "c1",
      code: "SAVE20",
      discountType: "percentage",
      value: 20,
      minSubtotal: 0,
    });
    prismaMock.coupon.update.mockResolvedValue({
      id: "c1",
      code: "SAVE20",
      discountType: "percentage",
      value: 20,
      minSubtotal: 50,
    });

    const res = await PATCH(jsonRequest({ id: "c1", minSubtotal: 50 }));
    expect(res.status).toBe(200);
    expect(prismaMock.coupon.update).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { code: "SAVE20", discountType: "percentage", value: 20, minSubtotal: 50 },
    });
  });
});

describe("DELETE /api/coupons", () => {
  it("rejects a delete without an id", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());
    const request = { url: "http://localhost/api/coupons" } as unknown as Request;

    const res = await DELETE(request);
    expect(res.status).toBe(400);
    expect(prismaMock.coupon.delete).not.toHaveBeenCalled();
  });

  it("deletes a coupon for admins", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());
    prismaMock.coupon.delete.mockResolvedValue({});
    const request = { url: "http://localhost/api/coupons?id=c1" } as unknown as Request;

    const res = await DELETE(request);
    expect(res.status).toBe(200);
    expect(prismaMock.coupon.delete).toHaveBeenCalledWith({ where: { id: "c1" } });
  });
});
