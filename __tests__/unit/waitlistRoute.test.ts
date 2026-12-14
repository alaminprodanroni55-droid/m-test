// __tests__/unit/waitlistRoute.test.ts
// Verifies the /api/waitlist hardening: POST input validation (product id,
// email, variant/size bounds), unknown-product 404, duplicate 409 via the
// pre-check and the P2002 race, empty-string normalization for variant/size,
// and PATCH only marking an entry "Notified" after a successful email send.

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
    product: {
      findUnique: jest.fn(),
    },
    waitlist: {
      findFirst: jest.fn(),
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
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

jest.mock("@/lib/notifications", () => ({
  sendBackInStockEmail: jest.fn(),
}));

import type { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { sendBackInStockEmail } from "@/lib/notifications";

import { POST, PATCH } from "@/app/api/waitlist/route";

const getServerSessionMock = getServerSession as jest.Mock;
const prismaMock = prisma as unknown as {
  product: { findUnique: jest.Mock };
  waitlist: {
    findFirst: jest.Mock;
    create: jest.Mock;
    findUnique: jest.Mock;
    update: jest.Mock;
  };
};
const sendMock = sendBackInStockEmail as jest.Mock;

function postRequest(body: unknown) {
  return { json: async () => body } as unknown as NextRequest;
}

function patchRequest(body: unknown) {
  return { json: async () => body } as unknown as Request;
}

function adminSession() {
  return { user: { id: "admin-1", email: "admin@test.com", role: "admin" } };
}

beforeEach(() => {
  jest.clearAllMocks();
  getServerSessionMock.mockResolvedValue(adminSession());
  prismaMock.product.findUnique.mockResolvedValue({ id: 1 });
  prismaMock.waitlist.findFirst.mockResolvedValue(null);
  prismaMock.waitlist.create.mockResolvedValue({ id: "w1" });
  prismaMock.waitlist.findUnique.mockResolvedValue({
    id: "w1",
    productId: 1,
    email: "a@b.com",
    variant: "",
    size: "",
    status: "Pending",
  });
  prismaMock.product.findUnique.mockResolvedValue({ id: 1, title: "T", image: "i" });
  sendMock.mockResolvedValue(true);
  prismaMock.waitlist.update.mockResolvedValue({ id: "w1", status: "Notified" });
});

describe("POST /api/waitlist", () => {
  it("rejects a non-numeric, negative, or fractional productId with 400", async () => {
    for (const productId of ["abc", -1, 1.5, null]) {
      const res = await POST(postRequest({ productId, email: "a@b.com" }));
      expect(res.status).toBe(400);
    }
    expect(prismaMock.product.findUnique).not.toHaveBeenCalled();
  });

  it("rejects an invalid email with 400", async () => {
    const res = await POST(postRequest({ productId: 1, email: "not-an-email" }));
    expect(res.status).toBe(400);
    expect(prismaMock.product.findUnique).not.toHaveBeenCalled();
  });

  it("returns 404 when the product does not exist", async () => {
    prismaMock.product.findUnique.mockResolvedValue(null);

    const res = await POST(postRequest({ productId: 999, email: "a@b.com" }));

    expect(res.status).toBe(404);
    expect(prismaMock.waitlist.create).not.toHaveBeenCalled();
  });

  it("normalizes the email and stores empty strings for missing variant/size", async () => {
    const res = await POST(postRequest({ productId: "1", email: "  A@B.com ", variant: "  ", size: undefined }));

    expect(res.status).toBe(200);
    expect(prismaMock.waitlist.create).toHaveBeenCalledWith({
      data: { productId: 1, email: "a@b.com", variant: "", size: "" },
    });
  });

  it("returns 409 when the pre-check finds an existing entry", async () => {
    prismaMock.waitlist.findFirst.mockResolvedValue({ id: "existing" });

    const res = await POST(postRequest({ productId: 1, email: "a@b.com" }));

    expect(res.status).toBe(409);
    expect(prismaMock.waitlist.create).not.toHaveBeenCalled();
  });

  it("returns 409 when a concurrent POST wins the race (P2002)", async () => {
    prismaMock.waitlist.create.mockRejectedValue({ code: "P2002" });

    const res = await POST(postRequest({ productId: 1, email: "a@b.com" }));

    expect(res.status).toBe(409);
  });
});

describe("PATCH /api/waitlist", () => {
  it("marks the entry Notified after a successful email dispatch", async () => {
    const res = await PATCH(patchRequest({ id: "w1" }));

    expect(res.status).toBe(200);
    expect(sendMock).toHaveBeenCalled();
    expect(prismaMock.waitlist.update).toHaveBeenCalledWith({
      where: { id: "w1" },
      data: { status: "Notified" },
    });
  });

  it("returns 502 and leaves the entry Pending when the email dispatch fails", async () => {
    sendMock.mockResolvedValue(false);

    const res = await PATCH(patchRequest({ id: "w1" }));

    expect(res.status).toBe(502);
    expect(prismaMock.waitlist.update).not.toHaveBeenCalled();
  });
});
