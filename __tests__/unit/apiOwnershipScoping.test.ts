// __tests__/unit/apiOwnershipScoping.test.ts
// Verifies per-user data scoping on the patron and order APIs: a caller can
// never read or mutate another user's records by supplying a foreign id, and
// the destructive demo-reseed endpoint refuses to run without an explicit
// confirmation flag or outside non-production environments.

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
    user: { findFirst: jest.fn(), findUnique: jest.fn() },
    address: { findFirst: jest.fn(), update: jest.fn(), create: jest.fn() },
    order: { findUnique: jest.fn(), update: jest.fn(), delete: jest.fn() },
    $transaction: jest.fn(),
    answer: { deleteMany: jest.fn() },
  },
}));

jest.mock("@/lib/notifications", () => ({
  sendOrderStatusUpdateEmail: jest.fn(),
  sendCustomerOrderEmail: jest.fn(),
  sendAdminTelegramAlert: jest.fn(),
}));

jest.mock("@/lib/cashback", () => ({
  calcCashbackAmount: jest.fn(),
  normalizeCashbackEmail: jest.fn(),
  parseStatsConfig: jest.fn(),
}));

jest.mock("next/cache", () => ({
  revalidateTag: jest.fn(),
  revalidatePath: jest.fn(),
}));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";

import { POST as patronPost } from "@/app/api/patron/route";
import { PATCH as orderPatch } from "@/app/api/orders/[id]/route";
import { POST as seedPost } from "@/app/api/admin/seed/route";

const getServerSessionMock = getServerSession as jest.Mock;
const userFindFirstMock = prisma.user.findFirst as jest.Mock;
const addressFindFirstMock = prisma.address.findFirst as jest.Mock;
const orderUpdateMock = prisma.order.update as jest.Mock;
const transactionMock = prisma.$transaction as jest.Mock;

function patronSession() {
  return { user: { id: "user-1", email: "owner@test.com", role: "user" } };
}

function adminSession() {
  return { user: { id: "admin-1", email: "admin@test.com", role: "admin" } };
}

function jsonRequest(url: string, body: unknown) {
  return { json: async () => body } as unknown as Request;
}

describe("patron address ownership (anti-IDOR)", () => {
  beforeEach(() => {
    getServerSessionMock.mockReset().mockResolvedValue(patronSession());
    userFindFirstMock.mockReset().mockResolvedValue({
      id: "user-1",
      email: "owner@test.com",
      status: "Active",
      passwordHash: null,
    });
    addressFindFirstMock.mockReset();
  });

  it("rejects an update targeting an address owned by another user with 403", async () => {
    addressFindFirstMock.mockResolvedValue(null);

    const res = await patronPost(
      jsonRequest("/api/patron", {
        id: "address-owned-by-someone-else",
        name: "Attacker Name",
        street: "1 Evil Lane",
        city: "Nowhere",
        postcode: "00000",
        phone: "+8800000000",
      })
    );

    expect(res.status).toBe(403);
    expect(prisma.address.update).not.toHaveBeenCalled();
  });

  it("allows updating an address owned by the caller", async () => {
    addressFindFirstMock.mockResolvedValue({ id: "addr-1", userId: "user-1" });
    (prisma.address.update as jest.Mock).mockResolvedValue({ id: "addr-1" });

    const res = await patronPost(
      jsonRequest("/api/patron", {
        id: "addr-1",
        name: "Legit Owner",
        street: "1 Home Street",
        city: "Dhaka",
        postcode: "1213",
        phone: "+880123456789",
      })
    );

    expect(res.status).toBe(200);
    expect(prisma.address.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "addr-1" } })
    );
  });
});

describe("order ownership and admin gate", () => {
  beforeEach(() => {
    getServerSessionMock.mockReset();
    orderUpdateMock.mockReset();
    transactionMock.mockReset();
  });

  it("rejects an unauthenticated order update with 401", async () => {
    getServerSessionMock.mockResolvedValue(null);

    const res = await orderPatch(
      jsonRequest("/api/orders/o1", { status: "Delivered" }),
      { params: Promise.resolve({ id: "o1" }) }
    );

    expect(res.status).toBe(401);
    expect(orderUpdateMock).not.toHaveBeenCalled();
  });

  it("rejects a non-admin order update with 401", async () => {
    getServerSessionMock.mockResolvedValue(patronSession());

    const res = await orderPatch(
      jsonRequest("/api/orders/o1", { status: "Delivered" }),
      { params: Promise.resolve({ id: "o1" }) }
    );

    expect(res.status).toBe(401);
    expect(orderUpdateMock).not.toHaveBeenCalled();
  });
});

describe("demo reseed guard", () => {
  beforeEach(() => {
    getServerSessionMock.mockReset().mockResolvedValue(adminSession());
    transactionMock.mockReset();
  });

  it("rejects a reseed without the confirmation flag with 400", async () => {
    const res = await seedPost(jsonRequest("/api/admin/seed", {}));

    expect(res.status).toBe(400);
    expect(transactionMock).not.toHaveBeenCalled();
  });

  it("rejects a reseed in production without ALLOW_DEMO_RESEED with 403", async () => {
    const env = process.env as Record<string, string | undefined>;
    const previousEnv = env["NODE_ENV"];
    env["NODE_ENV"] = "production";
    try {
      const res = await seedPost(jsonRequest("/api/admin/seed", { confirm: true }));
      expect(res.status).toBe(403);
      expect(transactionMock).not.toHaveBeenCalled();
    } finally {
      env["NODE_ENV"] = previousEnv;
    }
  });
});
