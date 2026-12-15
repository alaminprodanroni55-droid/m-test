// __tests__/unit/ugcRoute.test.ts
// Covers the UGC API route: admin-only writes, http(s) URL validation,
// catalog-verified product tagging, partial updates (PATCH), pagination with
// an X-Total-Count header, and the fail-closed GET.

jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number; headers?: Record<string, string> }) => {
      const headerStore = new Map<string, string>();
      if (init?.headers) {
        for (const [key, value] of Object.entries(init.headers)) headerStore.set(key, value);
      }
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

jest.mock("@/lib/error-handler", () => ({
  handleApiError: jest.fn(() => ({
    status: 500,
    json: async () => ({ error: "UGC API failed" }),
  })),
}));

jest.mock("@/lib/prisma", () => ({
  prisma: {
    ugcPost: {
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    product: {
      findUnique: jest.fn(),
    },
  },
}));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { GET, POST, PATCH, DELETE } from "@/app/api/ugc/route";

const mockedSession = getServerSession as jest.Mock;
const ugcMock = prisma.ugcPost as unknown as {
  findMany: jest.Mock;
  count: jest.Mock;
  create: jest.Mock;
  update: jest.Mock;
  delete: jest.Mock;
};
const productFindUnique = prisma.product.findUnique as unknown as jest.Mock;

const adminSession = { user: { role: "admin" } };

function makeRequest(url: string, body?: unknown, method = "GET") {
  return {
    url,
    method,
    json: async () => body,
  } as unknown as Request;
}

const jsonRequest = (body: unknown, method = "POST") =>
  makeRequest("http://localhost/api/ugc", body, method);

beforeEach(() => {
  jest.clearAllMocks();
  productFindUnique.mockResolvedValue({ id: 7 });
});

describe("UGC route", () => {
  describe("GET", () => {
    it("returns posts with the total count header", async () => {
      const posts = [{ id: "p1", username: "@a" }, { id: "p2", username: "@b" }];
      ugcMock.findMany.mockResolvedValue(posts);
      ugcMock.count.mockResolvedValue(42);

      const res = await GET(makeRequest("http://localhost/api/ugc"));

      expect(res.status).toBe(200);
      expect(await res.json()).toEqual(posts);
      expect(res.headers.get("X-Total-Count")).toBe("42");
      expect(ugcMock.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { date: "desc" } })
      );
    });

    it("caps the limit and honors pagination params", async () => {
      ugcMock.findMany.mockResolvedValue([]);
      ugcMock.count.mockResolvedValue(0);

      await GET(makeRequest("http://localhost/api/ugc?limit=9999&page=3"));

      expect(ugcMock.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 500, skip: 1000 })
      );
    });

    it("fails closed to an empty list when the database is unreachable", async () => {
      ugcMock.findMany.mockRejectedValue(new Error("db down"));
      ugcMock.count.mockRejectedValue(new Error("db down"));

      const res = await GET(makeRequest("http://localhost/api/ugc"));

      expect(res.status).toBe(200);
      expect(await res.json()).toEqual([]);
      expect(res.headers.get("X-Total-Count")).toBe("0");
    });
  });

  describe("POST", () => {
    it("rejects non-admin sessions", async () => {
      mockedSession.mockResolvedValue({ user: { role: "customer" } });

      const res = await POST(jsonRequest({ image: "https://x/y.jpg", productId: 7 }));

      expect(res.status).toBe(401);
      expect(ugcMock.create).not.toHaveBeenCalled();
    });

    it("creates a post with admin defaults", async () => {
      mockedSession.mockResolvedValue(adminSession);
      ugcMock.create.mockImplementation(async (args: { data: Record<string, unknown> }) => args.data);

      const res = await POST(
        jsonRequest({ image: "https://x/y.jpg", productId: 7, instagramUrl: "https://instagram.com/p/1" })
      );

      expect(res.status).toBe(200);
      expect(ugcMock.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ productId: 7, instagramUrl: "https://instagram.com/p/1" }),
      });
    });

    it("rejects non-http(s) instagram URLs", async () => {
      mockedSession.mockResolvedValue(adminSession);

      const res = await POST(
        jsonRequest({ image: "https://x/y.jpg", productId: 7, instagramUrl: "javascript:alert(1)" })
      );

      expect(res.status).toBe(400);
      expect(ugcMock.create).not.toHaveBeenCalled();
    });

    it("rejects a tagged product that does not exist", async () => {
      mockedSession.mockResolvedValue(adminSession);
      productFindUnique.mockResolvedValue(null);

      const res = await POST(jsonRequest({ image: "https://x/y.jpg", productId: 999 }));

      expect(res.status).toBe(400);
      expect(ugcMock.create).not.toHaveBeenCalled();
    });
  });

  describe("PATCH", () => {
    it("rejects non-admin sessions", async () => {
      mockedSession.mockResolvedValue(null);

      const res = await PATCH(jsonRequest({ id: "p1", likes: 5 }, "PATCH"));

      expect(res.status).toBe(401);
      expect(ugcMock.update).not.toHaveBeenCalled();
    });

    it("partially updates a post", async () => {
      mockedSession.mockResolvedValue(adminSession);
      ugcMock.update.mockImplementation(async (args: { where: unknown; data: Record<string, unknown> }) => ({
        id: "p1",
        ...args.data,
      }));

      const res = await PATCH(jsonRequest({ id: "p1", likes: 321 }, "PATCH"));

      expect(res.status).toBe(200);
      expect(ugcMock.update).toHaveBeenCalledWith({
        where: { id: "p1" },
        data: { likes: 321 },
      });
    });

    it("rejects a patched product that does not exist", async () => {
      mockedSession.mockResolvedValue(adminSession);
      productFindUnique.mockResolvedValue(null);

      const res = await PATCH(jsonRequest({ id: "p1", productId: 999 }, "PATCH"));

      expect(res.status).toBe(400);
      expect(ugcMock.update).not.toHaveBeenCalled();
    });
  });

  describe("DELETE", () => {
    it("rejects non-admin sessions", async () => {
      mockedSession.mockResolvedValue(null);

      const res = await DELETE(makeRequest("http://localhost/api/ugc?id=p1", undefined, "DELETE"));

      expect(res.status).toBe(401);
      expect(ugcMock.delete).not.toHaveBeenCalled();
    });

    it("requires an id", async () => {
      mockedSession.mockResolvedValue(adminSession);

      const res = await DELETE(makeRequest("http://localhost/api/ugc", undefined, "DELETE"));

      expect(res.status).toBe(400);
      expect(ugcMock.delete).not.toHaveBeenCalled();
    });

    it("deletes a post as admin", async () => {
      mockedSession.mockResolvedValue(adminSession);
      ugcMock.delete.mockResolvedValue({ id: "p1" });

      const res = await DELETE(makeRequest("http://localhost/api/ugc?id=p1", undefined, "DELETE"));

      expect(res.status).toBe(200);
      expect(ugcMock.delete).toHaveBeenCalledWith({ where: { id: "p1" } });
    });
  });
});
