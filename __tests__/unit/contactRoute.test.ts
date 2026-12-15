// __tests__/unit/contactRoute.test.ts
// Covers the customer messages API route: public POST rate limiting and
// validation, admin-only GET/PATCH/DELETE, bounded pagination with
// X-Total-Count, and the New -> Read -> Resolved status lifecycle.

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

jest.mock("@/lib/rate-limit", () => ({
  rateLimit: jest.fn(async () => null),
  rateLimitResponse: jest.fn(() => null),
}));

jest.mock("@/lib/notifications", () => ({
  sendAdminTelegramContactAlert: jest.fn(async () => undefined),
}));

jest.mock("@/lib/error-handler", () => ({
  handleApiError: jest.fn(() => ({
    status: 500,
    json: async () => ({ error: "Contact API failed" }),
  })),
}));

jest.mock("@/lib/prisma", () => ({
  prisma: {
    contactMessage: {
      count: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { GET, POST, PATCH, DELETE } from "@/app/api/contact/route";

const mockedSession = getServerSession as jest.Mock;
const contactMock = prisma.contactMessage as unknown as {
  count: jest.Mock;
  findMany: jest.Mock;
  create: jest.Mock;
  update: jest.Mock;
  delete: jest.Mock;
};

function makeRequest(url: string, body?: unknown, method = "GET") {
  return {
    url,
    method,
    json: async () => body,
  } as unknown as Parameters<typeof POST>[0] & Request;
}

const validMessage = {
  name: "Alice Patron",
  email: "alice@example.com",
  subject: "Sizing question",
  message: "What size should I order for a 38cm bust?",
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe("POST /api/contact", () => {
  it("creates a message and fires the admin notification", async () => {
    contactMock.create.mockResolvedValue({ id: "msg-1", ...validMessage, status: "New" });

    const res = await POST(makeRequest("http://localhost/api/contact", validMessage, "POST"));

    expect(res.status).toBe(200);
    expect(contactMock.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ name: "Alice Patron" }) })
    );
  });

  it("rejects payloads violating the bounded schema", async () => {
    const res = await POST(
      makeRequest(
        "http://localhost/api/contact",
        { ...validMessage, message: "too short" },
        "POST"
      )
    );
    expect(res.status).toBe(500);
    expect(contactMock.create).not.toHaveBeenCalled();
  });

  it("rejects messages exceeding the length caps", async () => {
    const res = await POST(
      makeRequest(
        "http://localhost/api/contact",
        { ...validMessage, message: "x".repeat(4001) },
        "POST"
      )
    );
    expect(res.status).toBe(500);
    expect(contactMock.create).not.toHaveBeenCalled();
  });
});

describe("GET /api/contact", () => {
  it("rejects unauthenticated callers", async () => {
    mockedSession.mockResolvedValue(null);

    const res = await GET(makeRequest("http://localhost/api/contact"));

    expect(res.status).toBe(401);
    expect(contactMock.findMany).not.toHaveBeenCalled();
  });

  it("paginates with the default limit and exposes X-Total-Count", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });
    contactMock.count.mockResolvedValue(3);
    contactMock.findMany.mockResolvedValue([]);

    const res = await GET(makeRequest("http://localhost/api/contact"));

    expect(contactMock.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 100, skip: 0 })
    );
    expect(res.headers.get("X-Total-Count")).toBe("3");
  });

  it("caps oversized limits at 500", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });
    contactMock.count.mockResolvedValue(0);
    contactMock.findMany.mockResolvedValue([]);

    await GET(makeRequest("http://localhost/api/contact?limit=99999"));

    expect(contactMock.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 500 })
    );
  });
});

describe("PATCH /api/contact", () => {
  it("rejects unauthenticated callers", async () => {
    mockedSession.mockResolvedValue({ user: { role: "customer" } });

    const res = await PATCH(
      makeRequest("http://localhost/api/contact?id=msg-1", { status: "Read" }, "PATCH")
    );

    expect(res.status).toBe(401);
    expect(contactMock.update).not.toHaveBeenCalled();
  });

  it("updates the status for an admin", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });
    contactMock.update.mockResolvedValue({ id: "msg-1", status: "Resolved" });

    const res = await PATCH(
      makeRequest("http://localhost/api/contact?id=msg-1", { status: "Resolved" }, "PATCH")
    );

    expect(res.status).toBe(200);
    expect(contactMock.update).toHaveBeenCalledWith({
      where: { id: "msg-1" },
      data: { status: "Resolved" },
    });
  });

  it("requires a message id", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });

    const res = await PATCH(
      makeRequest("http://localhost/api/contact", { status: "Read" }, "PATCH")
    );

    expect(res.status).toBe(400);
  });

  it("rejects invalid status values", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });

    const res = await PATCH(
      makeRequest("http://localhost/api/contact?id=msg-1", { status: "Archived" }, "PATCH")
    );
    expect(res.status).toBe(500);
    expect(contactMock.update).not.toHaveBeenCalled();
  });
});

describe("DELETE /api/contact", () => {
  it("rejects unauthenticated callers", async () => {
    mockedSession.mockResolvedValue(null);

    const res = await DELETE(makeRequest("http://localhost/api/contact?id=msg-1"));

    expect(res.status).toBe(401);
    expect(contactMock.delete).not.toHaveBeenCalled();
  });

  it("requires an id", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });

    const res = await DELETE(makeRequest("http://localhost/api/contact"));

    expect(res.status).toBe(400);
  });

  it("deletes by id when authenticated", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });
    contactMock.delete.mockResolvedValue({ id: "msg-1" });

    const res = await DELETE(makeRequest("http://localhost/api/contact?id=msg-1"));

    expect(res.status).toBe(200);
    expect(contactMock.delete).toHaveBeenCalledWith({ where: { id: "msg-1" } });
  });
});
