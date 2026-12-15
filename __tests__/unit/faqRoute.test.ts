// __tests__/unit/faqRoute.test.ts
// Covers the FAQ API route: admin-only writes, content edits via PATCH,
// atomic reorder payloads with 404s for stale ids, pagination with an
// X-Total-Count header, and delete guards.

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
    json: async () => ({ error: "FAQ API failed" }),
  })),
}));

jest.mock("@/lib/prisma", () => ({
  prisma: {
    faq: {
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    $transaction: jest.fn(async (ops: unknown[]) => ops),
  },
}));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { GET, POST, PATCH, DELETE } from "@/app/api/faq/route";

const mockedSession = getServerSession as jest.Mock;
const faqMock = prisma.faq as unknown as {
  findMany: jest.Mock;
  count: jest.Mock;
  create: jest.Mock;
  update: jest.Mock;
  delete: jest.Mock;
};
const transactionMock = prisma.$transaction as unknown as jest.Mock;

const adminSession = { user: { role: "admin" } };

function makeRequest(url: string, body?: unknown, method = "GET") {
  return {
    url,
    method,
    json: async () => body,
  } as unknown as Request;
}

beforeEach(() => {
  jest.clearAllMocks();
  faqMock.findMany.mockResolvedValue([{ id: "f1" }]);
});

describe("FAQ route", () => {
  describe("GET", () => {
    it("returns FAQs ordered by display order with the total count header", async () => {
      faqMock.findMany.mockResolvedValue([{ id: "f1", order: 0 }, { id: "f2", order: 1 }]);
      faqMock.count.mockResolvedValue(9);

      const res = await GET(makeRequest("http://localhost/api/faq"));

      expect(res.status).toBe(200);
      expect(await res.json()).toHaveLength(2);
      expect(res.headers.get("X-Total-Count")).toBe("9");
      expect(faqMock.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { order: "asc" } })
      );
    });

    it("caps the limit and honors pagination params", async () => {
      faqMock.count.mockResolvedValue(0);

      await GET(makeRequest("http://localhost/api/faq?limit=9999&page=2"));

      expect(faqMock.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 500, skip: 500 })
      );
    });
  });

  describe("POST", () => {
    it("rejects non-admin sessions", async () => {
      mockedSession.mockResolvedValue({ user: { role: "customer" } });

      const res = await POST(
        makeRequest("http://localhost/api/faq", { question: "Q?", answer: "A" }, "POST")
      );

      expect(res.status).toBe(401);
      expect(faqMock.create).not.toHaveBeenCalled();
    });

    it("creates an FAQ item as admin", async () => {
      mockedSession.mockResolvedValue(adminSession);
      faqMock.create.mockImplementation(async (args: { data: Record<string, unknown> }) => args.data);

      const res = await POST(
        makeRequest("http://localhost/api/faq", { question: "Q?", answer: "A", order: 2 }, "POST")
      );

      expect(res.status).toBe(200);
      expect(faqMock.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ question: "Q?", answer: "A", order: 2 }),
      });
    });
  });

  describe("PATCH", () => {
    it("rejects non-admin sessions", async () => {
      mockedSession.mockResolvedValue(null);

      const res = await PATCH(
        makeRequest("http://localhost/api/faq", { id: "f1", answer: "new" }, "PATCH")
      );

      expect(res.status).toBe(401);
      expect(faqMock.update).not.toHaveBeenCalled();
    });

    it("edits an existing item's content", async () => {
      mockedSession.mockResolvedValue(adminSession);
      faqMock.update.mockImplementation(async (args: { where: unknown; data: Record<string, unknown> }) => ({
        id: "f1",
        ...args.data,
      }));

      const res = await PATCH(
        makeRequest("http://localhost/api/faq", { id: "f1", answer: "Updated answer" }, "PATCH")
      );

      expect(res.status).toBe(200);
      expect(faqMock.update).toHaveBeenCalledWith({
        where: { id: "f1" },
        data: { answer: "Updated answer" },
      });
    });

    it("returns 404 when editing a nonexistent item", async () => {
      mockedSession.mockResolvedValue(adminSession);
      faqMock.findMany.mockResolvedValue([]);

      const res = await PATCH(
        makeRequest("http://localhost/api/faq", { id: "ghost", answer: "x" }, "PATCH")
      );

      expect(res.status).toBe(404);
      expect(faqMock.update).not.toHaveBeenCalled();
    });

    it("reorders items in one atomic transaction", async () => {
      mockedSession.mockResolvedValue(adminSession);
      faqMock.findMany.mockResolvedValue([{ id: "f1" }, { id: "f2" }]);

      const res = await PATCH(
        makeRequest(
          "http://localhost/api/faq",
          { items: [{ id: "f1", order: 0 }, { id: "f2", order: 1 }] },
          "PATCH"
        )
      );

      expect(res.status).toBe(200);
      expect(transactionMock).toHaveBeenCalledTimes(1);
      expect(faqMock.update).toHaveBeenCalledWith({ where: { id: "f1" }, data: { order: 0 } });
      expect(faqMock.update).toHaveBeenCalledWith({ where: { id: "f2" }, data: { order: 1 } });
    });

    it("returns 404 when reordering with a stale id and skips the transaction", async () => {
      mockedSession.mockResolvedValue(adminSession);
      faqMock.findMany.mockResolvedValue([{ id: "f1" }]);

      const res = await PATCH(
        makeRequest(
          "http://localhost/api/faq",
          { items: [{ id: "f1", order: 0 }, { id: "ghost", order: 1 }] },
          "PATCH"
        )
      );

      expect(res.status).toBe(404);
      expect(transactionMock).not.toHaveBeenCalled();
      expect(faqMock.update).not.toHaveBeenCalled();
    });
  });

  describe("DELETE", () => {
    it("rejects non-admin sessions", async () => {
      mockedSession.mockResolvedValue(null);

      const res = await DELETE(makeRequest("http://localhost/api/faq?id=f1", undefined, "DELETE"));

      expect(res.status).toBe(401);
      expect(faqMock.delete).not.toHaveBeenCalled();
    });

    it("requires an id", async () => {
      mockedSession.mockResolvedValue(adminSession);

      const res = await DELETE(makeRequest("http://localhost/api/faq", undefined, "DELETE"));

      expect(res.status).toBe(400);
      expect(faqMock.delete).not.toHaveBeenCalled();
    });

    it("deletes an item as admin", async () => {
      mockedSession.mockResolvedValue(adminSession);
      faqMock.delete.mockResolvedValue({ id: "f1" });

      const res = await DELETE(makeRequest("http://localhost/api/faq?id=f1", undefined, "DELETE"));

      expect(res.status).toBe(200);
      expect(faqMock.delete).toHaveBeenCalledWith({ where: { id: "f1" } });
    });
  });
});
