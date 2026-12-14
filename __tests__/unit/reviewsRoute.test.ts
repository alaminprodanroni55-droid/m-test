// __tests__/unit/reviewsRoute.test.ts
// Verifies the reviews API hardening: rate limiting on public submissions,
// moderation status (public POSTs are Pending, admin POSTs are Approved),
// admin-only backdating, exact verified-buyer matching through OrderItem,
// approved-only storefront GET with pagination caps, admin-gated status
// changes, and cookie-deduplicated helpful votes.

jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => {
      const response: Record<string, unknown> = {
        status: init?.status ?? 200,
        json: async () => body,
        headers: { set: jest.fn() },
        cookies: { set: jest.fn() },
      };
      return response;
    },
  },
}));

jest.mock("next/cache", () => ({
  revalidateTag: jest.fn(),
}));

jest.mock("next-auth", () => ({
  getServerSession: jest.fn(),
}));

jest.mock("@/lib/auth", () => ({
  authOptions: {},
}));

jest.mock("@/lib/prisma", () => ({
  prisma: {
    review: {
      count: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      aggregate: jest.fn(),
    },
    product: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    orderItem: {
      count: jest.fn(),
    },
  },
}));

jest.mock("@/lib/rate-limit", () => ({
  rateLimit: jest.fn(async () => ({ success: true, limit: 5, remaining: 4, reset: new Date() })),
  rateLimitResponse: jest.fn((result: { success: boolean }) =>
    result.success ? null : { status: 429, json: async () => ({ error: "Too many requests." }) }
  ),
}));

jest.mock("@/lib/error-handler", () => ({
  handleApiError: jest.fn(() => ({
    status: 500,
    json: async () => ({ error: "handled" }),
  })),
}));

import { getServerSession } from "next-auth";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { handleApiError } from "@/lib/error-handler";

import { GET, POST, PATCH } from "@/app/api/reviews/route";

const getServerSessionMock = getServerSession as jest.Mock;
const rateLimitMock = rateLimit as jest.Mock;
const handleApiErrorMock = handleApiError as jest.Mock;
const prismaMock = prisma as unknown as {
  review: {
    count: jest.Mock;
    findMany: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    aggregate: jest.Mock;
  };
  product: { update: jest.Mock };
  orderItem: { count: jest.Mock };
};

function session(role?: string) {
  return role ? { user: { email: "u@test.com", role } } : null;
}

function postRequest(body: unknown, cookie?: string) {
  return {
    json: async () => body,
    cookies: { get: () => (cookie ? { value: cookie } : undefined) },
    headers: new Headers(),
  } as unknown as import("next/server").NextRequest;
}

function patchRequest(body: unknown, search = "?reviewId=r1", cookie?: string) {
  return {
    json: async () => body,
    url: `https://x.test${search}`,
    cookies: { get: (name: string) => (cookie ? { value: cookie } : undefined) },
    headers: new Headers(),
  } as unknown as import("next/server").NextRequest;
}

beforeEach(() => {
  jest.clearAllMocks();
  getServerSessionMock.mockResolvedValue(null);
  rateLimitMock.mockResolvedValue({ success: true, limit: 5, remaining: 4, reset: new Date() });
  prismaMock.review.create.mockResolvedValue({ id: "r1", images: null, videos: null, rating: 5 });
  prismaMock.review.update.mockResolvedValue({ id: "r1", productId: 1, helpfulCount: 2, images: null, videos: null });
  prismaMock.review.aggregate.mockResolvedValue({ _avg: { rating: 4.5 }, _count: { id: 2 } });
  prismaMock.product.update.mockResolvedValue({});
  prismaMock.orderItem.count.mockResolvedValue(0);
});

describe("POST /api/reviews", () => {
  it("returns 429 when rate limited", async () => {
    rateLimitMock.mockResolvedValue({ success: false, limit: 5, remaining: 0, reset: new Date() });

    const res = await POST(postRequest({ productId: 1, author: "A", rating: 5, title: "T", content: "C" }));

    expect(res.status).toBe(429);
    expect(prismaMock.review.create).not.toHaveBeenCalled();
  });

  it("creates public submissions as Pending, ignores client-supplied dates, and syncs ratings", async () => {
    await POST(
      postRequest({ productId: 1, author: "A", rating: 5, title: "T", content: "C", date: "2020-01-01T00:00:00Z" })
    );

    const data = prismaMock.review.create.mock.calls[0][0].data;
    expect(data.status).toBe("Pending");
    expect(data.verified).toBe(false);
    expect(data.date).not.toBe(new Date("2020-01-01T00:00:00Z"));
    expect(prismaMock.product.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { rating: 4.5, reviewsCount: 2 },
    });
  });

  it("lets admins publish as Approved, override verified, and backdate", async () => {
    getServerSessionMock.mockResolvedValue(session("admin"));

    await POST(
      postRequest({
        productId: 1,
        author: "A",
        rating: 5,
        title: "T",
        content: "C",
        verified: true,
        date: "2020-01-01T00:00:00Z",
      })
    );

    const data = prismaMock.review.create.mock.calls[0][0].data;
    expect(data.status).toBe("Approved");
    expect(data.verified).toBe(true);
    expect(data.date).toEqual(new Date("2020-01-01T00:00:00Z"));
  });

  it("marks verified buyers through an exact OrderItem match", async () => {
    getServerSessionMock.mockResolvedValue({ user: { email: "Buyer@Test.com", role: "customer" } });
    prismaMock.orderItem.count.mockResolvedValue(1);

    await POST(postRequest({ productId: 7, author: "A", rating: 4, title: "T", content: "C" }));

    expect(prismaMock.orderItem.count).toHaveBeenCalledWith({
      where: {
        productId: 7,
        order: {
          email: { equals: "buyer@test.com", mode: "insensitive" },
          status: { notIn: ["Cancelled", "Refunded"] },
        },
      },
    });
    expect(prismaMock.review.create.mock.calls[0][0].data.verified).toBe(true);
  });

  it("rejects a zero-star rating through schema validation", async () => {
    const res = await POST(postRequest({ productId: 1, author: "A", rating: 0, title: "T", content: "C" }));

    expect(handleApiErrorMock).toHaveBeenCalledTimes(1);
    const error = handleApiErrorMock.mock.calls[0][0];
    expect(error instanceof ZodError || (error as { name?: string }).name === "ZodError").toBe(true);
    expect(prismaMock.review.create).not.toHaveBeenCalled();
    expect(res.json).toBeDefined();
  });
});

describe("GET /api/reviews", () => {
  it("serves only Approved reviews for a product and caps the limit", async () => {
    prismaMock.review.count.mockResolvedValue(60);
    prismaMock.review.findMany.mockResolvedValue([]);

    await GET({ url: "https://x.test/api/reviews?productId=5&limit=500" } as unknown as Request);

    expect(prismaMock.review.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { productId: 5, status: "Approved" },
        take: 100,
      })
    );
  });

  it("gates all=true behind the admin role and defaults the limit to 100", async () => {
    prismaMock.review.count.mockResolvedValue(0);
    prismaMock.review.findMany.mockResolvedValue([]);

    const denied = await GET({ url: "https://x.test/api/reviews?all=true" } as unknown as Request);
    expect(denied.status).toBe(401);

    getServerSessionMock.mockResolvedValue(session("admin"));
    await GET({ url: "https://x.test/api/reviews?all=true" } as unknown as Request);
    expect(prismaMock.review.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 100 }));
  });

  it("rejects a malformed productId with 400", async () => {
    const res = await GET({ url: "https://x.test/api/reviews?productId=abc" } as unknown as Request);
    expect(res.status).toBe(400);
  });
});

describe("PATCH /api/reviews", () => {
  it("gates moderation status changes behind the admin role", async () => {
    const res = await PATCH(patchRequest({ status: "Approved" }));

    expect(res.status).toBe(401);
    expect(prismaMock.review.update).not.toHaveBeenCalled();
  });

  it("lets admins change status and re-syncs the rating", async () => {
    getServerSessionMock.mockResolvedValue(session("admin"));
    prismaMock.review.update.mockResolvedValue({ id: "r1", productId: 1, status: "Hidden", images: null, videos: null });

    const res = await PATCH(patchRequest({ status: "Hidden" }));

    expect(res.status).toBe(200);
    expect(prismaMock.review.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "Hidden" }) })
    );
    expect(prismaMock.product.update).toHaveBeenCalled();
  });

  it("increments a first-time helpful vote and sets the dedup cookie", async () => {
    const res = await PATCH(patchRequest({}, "?reviewId=r1"));

    expect(res.status).toBe(200);
    expect(prismaMock.review.update).toHaveBeenCalledWith({
      where: { id: "r1" },
      data: { helpfulCount: { increment: 1 } },
    });
    expect(res.cookies.set).toHaveBeenCalledWith(
      "atelier_review_votes",
      JSON.stringify(["r1"]),
      expect.objectContaining({ httpOnly: true, sameSite: "lax" })
    );
  });

  it("rejects a repeat helpful vote from the same browser with 409", async () => {
    const cookie = JSON.stringify(["r1"]);

    const res = await PATCH(patchRequest({}, "?reviewId=r1", cookie));

    expect(res.status).toBe(409);
    expect(prismaMock.review.update).not.toHaveBeenCalled();
  });
});
