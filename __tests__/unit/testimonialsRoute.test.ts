// __tests__/unit/testimonialsRoute.test.ts
// Covers the testimonials API route: admin-only writes, http(s) media URL
// validation, partial updates that never resurrect schema defaults, and
// pagination with an X-Total-Count header.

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
    json: async () => ({ error: "Testimonials API failed" }),
  })),
}));

jest.mock("@/lib/prisma", () => ({
  prisma: {
    testimonial: {
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { GET, POST, PATCH, DELETE } from "@/app/api/testimonials/route";

const mockedSession = getServerSession as jest.Mock;
const testimonialMock = prisma.testimonial as unknown as {
  findMany: jest.Mock;
  count: jest.Mock;
  create: jest.Mock;
  update: jest.Mock;
  delete: jest.Mock;
};

const adminSession = { user: { role: "admin" } };

function makeRequest(url: string, body?: unknown, method = "GET") {
  return {
    url,
    method,
    json: async () => body,
  } as unknown as Request;
}

const validStory = {
  name: "Amelia R.",
  quote: "The atelier exceeded every expectation.",
  rating: 5,
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe("Testimonials route", () => {
  describe("GET", () => {
    it("returns stories with the total count header", async () => {
      const stories = [{ id: "t1", name: "A" }, { id: "t2", name: "B" }];
      testimonialMock.findMany.mockResolvedValue(stories);
      testimonialMock.count.mockResolvedValue(17);

      const res = await GET(makeRequest("http://localhost/api/testimonials"));

      expect(res.status).toBe(200);
      expect(await res.json()).toEqual(stories);
      expect(res.headers.get("X-Total-Count")).toBe("17");
      expect(testimonialMock.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { date: "desc" } })
      );
    });

    it("caps the limit and honors pagination params", async () => {
      testimonialMock.findMany.mockResolvedValue([]);
      testimonialMock.count.mockResolvedValue(0);

      await GET(makeRequest("http://localhost/api/testimonials?limit=9999&page=2"));

      expect(testimonialMock.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 500, skip: 500 })
      );
    });

    it("fails closed to an empty list when the database is unreachable", async () => {
      testimonialMock.findMany.mockRejectedValue(new Error("db down"));
      testimonialMock.count.mockRejectedValue(new Error("db down"));

      const res = await GET(makeRequest("http://localhost/api/testimonials"));

      expect(res.status).toBe(200);
      expect(await res.json()).toEqual([]);
      expect(res.headers.get("X-Total-Count")).toBe("0");
    });
  });

  describe("POST", () => {
    it("rejects non-admin sessions", async () => {
      mockedSession.mockResolvedValue({ user: { role: "customer" } });

      const res = await POST(makeRequest("http://localhost/api/testimonials", validStory, "POST"));

      expect(res.status).toBe(401);
      expect(testimonialMock.create).not.toHaveBeenCalled();
    });

    it("creates a story with admin defaults", async () => {
      mockedSession.mockResolvedValue(adminSession);
      testimonialMock.create.mockImplementation(async (args: { data: Record<string, unknown> }) => args.data);

      const res = await POST(makeRequest("http://localhost/api/testimonials", validStory, "POST"));

      expect(res.status).toBe(200);
      expect(testimonialMock.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ name: "Amelia R.", verified: true, title: "Verified Patron" }),
      });
    });

    it("rejects non-http(s) media URLs", async () => {
      mockedSession.mockResolvedValue(adminSession);

      const res = await POST(
        makeRequest(
          "http://localhost/api/testimonials",
          { ...validStory, avatar: "javascript:alert(1)" },
          "POST"
        )
      );

      expect(res.status).toBe(400);
      expect(testimonialMock.create).not.toHaveBeenCalled();
    });

    it("accepts empty media fields", async () => {
      mockedSession.mockResolvedValue(adminSession);
      testimonialMock.create.mockImplementation(async (args: { data: Record<string, unknown> }) => args.data);

      const res = await POST(
        makeRequest("http://localhost/api/testimonials", { ...validStory, avatar: "", image: null }, "POST")
      );

      expect(res.status).toBe(200);
    });
  });

  describe("PATCH", () => {
    it("rejects non-admin sessions", async () => {
      mockedSession.mockResolvedValue(null);

      const res = await PATCH(makeRequest("http://localhost/api/testimonials", { id: "t1" }, "PATCH"));

      expect(res.status).toBe(401);
      expect(testimonialMock.update).not.toHaveBeenCalled();
    });

    it("partially updates without resurrecting the title default", async () => {
      mockedSession.mockResolvedValue(adminSession);
      testimonialMock.update.mockImplementation(async (args: { where: unknown; data: Record<string, unknown> }) => ({
        id: "t1",
        ...args.data,
      }));

      const res = await PATCH(
        makeRequest("http://localhost/api/testimonials", { id: "t1", rating: 4 }, "PATCH")
      );

      expect(res.status).toBe(200);
      expect(testimonialMock.update).toHaveBeenCalledWith({
        where: { id: "t1" },
        data: { rating: 4 },
      });
    });

    it("rejects non-http(s) patched media URLs", async () => {
      mockedSession.mockResolvedValue(adminSession);

      const res = await PATCH(
        makeRequest("http://localhost/api/testimonials", { id: "t1", video: "data:text/html,x" }, "PATCH")
      );

      expect(res.status).toBe(400);
      expect(testimonialMock.update).not.toHaveBeenCalled();
    });
  });

  describe("DELETE", () => {
    it("rejects non-admin sessions", async () => {
      mockedSession.mockResolvedValue(null);

      const res = await DELETE(makeRequest("http://localhost/api/testimonials?id=t1", undefined, "DELETE"));

      expect(res.status).toBe(401);
      expect(testimonialMock.delete).not.toHaveBeenCalled();
    });

    it("requires an id", async () => {
      mockedSession.mockResolvedValue(adminSession);

      const res = await DELETE(makeRequest("http://localhost/api/testimonials", undefined, "DELETE"));

      expect(res.status).toBe(400);
      expect(testimonialMock.delete).not.toHaveBeenCalled();
    });

    it("deletes a story as admin", async () => {
      mockedSession.mockResolvedValue(adminSession);
      testimonialMock.delete.mockResolvedValue({ id: "t1" });

      const res = await DELETE(makeRequest("http://localhost/api/testimonials?id=t1", undefined, "DELETE"));

      expect(res.status).toBe(200);
      expect(testimonialMock.delete).toHaveBeenCalledWith({ where: { id: "t1" } });
    });
  });
});
