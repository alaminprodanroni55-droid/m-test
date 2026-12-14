// __tests__/unit/statsRoute.test.ts
// Verifies the /api/stats route guards: admin-gated base-value exposure on
// GET, admin-only PATCH, server-side counter sanitization before persist,
// and revalidation after a successful save.

jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: async () => body,
    }),
  },
}));

jest.mock("next/cache", () => ({
  revalidateTag: jest.fn(),
  revalidatePath: jest.fn(),
}));

jest.mock("next-auth", () => ({
  getServerSession: jest.fn(),
}));

jest.mock("@/lib/auth", () => ({
  authOptions: {},
}));

jest.mock("@/lib/prisma", () => ({
  prisma: {
    storeSetting: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
    user: {
      count: jest.fn(),
    },
  },
}));

import { getServerSession } from "next-auth";
import { revalidateTag, revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

import { GET, PATCH } from "@/app/api/stats/route";

const getServerSessionMock = getServerSession as jest.Mock;
const prismaMock = prisma as unknown as {
  storeSetting: {
    findUnique: jest.Mock;
    upsert: jest.Mock;
  };
  user: { count: jest.Mock };
};

function adminSession() {
  return { user: { id: "admin-1", email: "admin@test.com", role: "admin" } };
}

function getRequest(url = "http://localhost/api/stats") {
  return { url } as unknown as Request;
}

function patchRequest(body: unknown) {
  return { json: async () => body } as unknown as Request;
}

beforeEach(() => {
  jest.clearAllMocks();
  getServerSessionMock.mockResolvedValue(null);
  prismaMock.user.count.mockResolvedValue(0);
});

describe("GET /api/stats", () => {
  it("never exposes isolated base values to anonymous ?admin=true callers", async () => {
    prismaMock.storeSetting.findUnique.mockResolvedValue({
      statsConfig: [{ id: "stat-1", value: 50000, baseValue: 50000, hybrid: true, label: "VIP Patrons" }],
    });
    prismaMock.user.count.mockResolvedValue(7);

    const res = await GET(getRequest("http://localhost/api/stats?admin=true"));
    const data = await res.json();

    expect(data[0].value).toBe(50007);
    expect(data[0].baseValue).toBe(50000);
  });

  it("returns the isolated base value to authenticated admins", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());
    prismaMock.storeSetting.findUnique.mockResolvedValue({
      statsConfig: [{ id: "stat-1", value: 50000, baseValue: 50000, hybrid: true, label: "VIP Patrons" }],
    });
    prismaMock.user.count.mockResolvedValue(7);

    const res = await GET(getRequest("http://localhost/api/stats?admin=true"));
    const data = await res.json();

    expect(data[0].value).toBe(50000);
  });

  it("serves the starter template to authenticated admins when unconfigured", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());
    prismaMock.storeSetting.findUnique.mockResolvedValue(null);

    const res = await GET(getRequest("http://localhost/api/stats?admin=true"));
    const data = await res.json();

    expect(data).toHaveLength(4);
  });
});

describe("PATCH /api/stats", () => {
  it("returns 401 for non-admin sessions", async () => {
    getServerSessionMock.mockResolvedValue({ user: { role: "customer" } });

    const res = await PATCH(patchRequest([{ id: "stat-1", value: 1, label: "X" }]));

    expect(res.status).toBe(401);
    expect(prismaMock.storeSetting.upsert).not.toHaveBeenCalled();
  });

  it("sanitizes the payload and persists counters next to the other statsConfig keys", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());
    prismaMock.storeSetting.findUnique.mockResolvedValue({
      statsConfig: JSON.stringify({ enabled: true, cashbackPercent: 2, counters: [] }),
    });
    prismaMock.storeSetting.upsert.mockResolvedValue({});

    const res = await PATCH(
      patchRequest([
        { id: "stat-1", value: 99999, baseValue: 500, hybrid: true, label: "VIP Patrons", prefix: "$".repeat(100), suffix: "+".repeat(100) },
        { id: "stat-9", value: 3 },
        { id: "stat-2", value: 120, label: "Countries Delivered", suffix: "+" },
      ])
    );
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data).toHaveLength(2);
    expect(data[0]).toMatchObject({ value: 500, baseValue: 500, prefix: "$".repeat(12), suffix: "+".repeat(12) });

    const persisted = prismaMock.storeSetting.upsert.mock.calls[0][0];
    const savedConfig = persisted.update.statsConfig;
    expect(savedConfig.enabled).toBe(true);
    expect(savedConfig.cashbackPercent).toBe(2);
    expect(savedConfig.counters).toHaveLength(2);
    expect(savedConfig.counters[0].value).toBe(500);
    expect(revalidateTag).toHaveBeenCalledWith("settings");
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it("returns 400 when every counter is dropped by sanitization", async () => {
    getServerSessionMock.mockResolvedValue(adminSession());

    const res = await PATCH(patchRequest([{ id: "stat-9", value: 5 }]));

    expect(res.status).toBe(400);
    expect(prismaMock.storeSetting.upsert).not.toHaveBeenCalled();
  });
});
