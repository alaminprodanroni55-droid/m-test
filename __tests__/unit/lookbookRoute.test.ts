// __tests__/unit/lookbookRoute.test.ts
// Covers the lookbook API route: admin-only writes, catalog-verified product
// tagging, the race-safe first-run demo bootstrap, productIds normalization,
// and partial updates.

jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => {
      const headerStore = new Map<string, string>();
      return {
        status: init?.status ?? 200,
        headers: {
          set: (key: string, value: string) => headerStore.set(key, value),
          get: (key: string) => headerStore.get(key) ?? null,
        },
        json: async () => body,
      };
    },
  },
}));

jest.mock("next-auth", () => ({
  getServerSession: jest.fn(),
}));

jest.mock("@/lib/auth", () => ({
  authOptions: {},
}));

jest.mock("next/cache", () => ({
  revalidatePath: jest.fn(),
  revalidateTag: jest.fn(),
}));

jest.mock("@/lib/error-handler", () => ({
  handleApiError: jest.fn(() => ({
    status: 500,
    json: async () => ({ error: "Lookbook API failed" }),
  })),
}));

const lookbookTxMock = {
  $executeRaw: jest.fn(async () => undefined),
  lookbook: {
    count: jest.fn(),
    createMany: jest.fn(async () => ({ count: 0 })),
  },
};

jest.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: jest.fn(async (callback: (tx: typeof lookbookTxMock) => Promise<void>) =>
      callback(lookbookTxMock)
    ),
    lookbook: {
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    product: {
      findMany: jest.fn(async () => []),
    },
  },
}));

import { getServerSession } from "next-auth";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { GET, POST, PATCH, DELETE } from "@/app/api/lookbook/route";

const mockedSession = getServerSession as jest.Mock;
const lookbookMock = prisma.lookbook as unknown as {
  findMany: jest.Mock;
  create: jest.Mock;
  update: jest.Mock;
  delete: jest.Mock;
};
const productFindMany = prisma.product.findMany as unknown as jest.Mock;

function makeRequest(url: string, body?: unknown, method = "GET") {
  return {
    url,
    method,
    json: async () => body,
  } as unknown as Request;
}

const validLook = {
  title: "Florence Atelier Series",
  description: "Tailored autumn silhouettes.",
  image: "https://images.unsplash.com/cover.jpg",
  category: "Editorial",
  productIds: [1, 2],
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe("GET /api/lookbook", () => {
  it("normalizes stringified productIds from legacy rows", async () => {
    lookbookMock.findMany.mockResolvedValue([
      { id: "look-1", title: "A", productIds: "[1,2]" },
      { id: "look-2", title: "B", productIds: [3] },
    ]);

    const res = await GET();
    const data = await res.json();

    expect(data[0].productIds).toEqual([1, 2]);
    expect(data[1].productIds).toEqual([3]);
  });

  it("bootstraps demo looks behind the advisory lock only when empty", async () => {
    lookbookMock.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: "seeded", title: "Demo", productIds: [] }]);

    const res = await GET();
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(lookbookTxMock.$executeRaw).toHaveBeenCalled();
    expect(lookbookTxMock.lookbook.count).toHaveBeenCalled();
    expect(lookbookTxMock.lookbook.createMany).toHaveBeenCalledTimes(1);
    expect(data).toHaveLength(1);
  });

  it("skips seeding when rows already exist", async () => {
    lookbookMock.findMany.mockResolvedValue([{ id: "look-1", title: "A", productIds: [] }]);

    await GET();

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

describe("POST /api/lookbook", () => {
  it("rejects unauthenticated callers", async () => {
    mockedSession.mockResolvedValue(null);

    const res = await POST(makeRequest("http://localhost/api/lookbook", validLook, "POST"));

    expect(res.status).toBe(401);
    expect(lookbookMock.create).not.toHaveBeenCalled();
  });

  it("creates a look and purges the storefront cache", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });
    productFindMany.mockResolvedValue([{ id: 1 }, { id: 2 }]);
    lookbookMock.create.mockResolvedValue({ id: "look-9", ...validLook, productIds: [1, 2] });

    const res = await POST(makeRequest("http://localhost/api/lookbook", validLook, "POST"));

    expect(res.status).toBe(200);
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidateTag).toHaveBeenCalledWith("lookbook");
  });

  it("rejects tagged products that do not exist in the catalog", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });
    productFindMany.mockResolvedValue([{ id: 1 }]);

    const res = await POST(
      makeRequest("http://localhost/api/lookbook", { ...validLook, productIds: [1, 999] }, "POST")
    );

    expect(res.status).toBe(400);
    expect(lookbookMock.create).not.toHaveBeenCalled();
  });

  it("rejects non-positive product ids", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });

    const res = await POST(
      makeRequest("http://localhost/api/lookbook", { ...validLook, productIds: [-3] }, "POST")
    );

    expect(res.status).toBe(500);
    expect(lookbookMock.create).not.toHaveBeenCalled();
  });
});

describe("PATCH /api/lookbook", () => {
  it("rejects unauthenticated callers", async () => {
    mockedSession.mockResolvedValue({ user: { role: "customer" } });

    const res = await PATCH(
      makeRequest("http://localhost/api/lookbook", { id: "look-1", title: "New" }, "PATCH")
    );

    expect(res.status).toBe(401);
    expect(lookbookMock.update).not.toHaveBeenCalled();
  });

  it("applies a partial update and dedupes tagged ids", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });
    productFindMany.mockResolvedValue([{ id: 1 }, { id: 2 }]);
    lookbookMock.update.mockResolvedValue({ id: "look-1", productIds: [1, 2] });

    const res = await PATCH(
      makeRequest(
        "http://localhost/api/lookbook",
        { id: "look-1", title: "Updated", productIds: [1, 2, 2] },
        "PATCH"
      )
    );

    expect(res.status).toBe(200);
    expect(lookbookMock.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ title: "Updated", productIds: [1, 2] }),
      })
    );
  });
});

describe("DELETE /api/lookbook", () => {
  it("rejects unauthenticated callers", async () => {
    mockedSession.mockResolvedValue(null);

    const res = await DELETE(makeRequest("http://localhost/api/lookbook?id=look-1"));

    expect(res.status).toBe(401);
    expect(lookbookMock.delete).not.toHaveBeenCalled();
  });

  it("requires an id", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });

    const res = await DELETE(makeRequest("http://localhost/api/lookbook"));

    expect(res.status).toBe(400);
  });

  it("deletes by id when authenticated", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });
    lookbookMock.delete.mockResolvedValue({ id: "look-1" });

    const res = await DELETE(makeRequest("http://localhost/api/lookbook?id=look-1"));

    expect(res.status).toBe(200);
    expect(lookbookMock.delete).toHaveBeenCalledWith({ where: { id: "look-1" } });
  });
});
