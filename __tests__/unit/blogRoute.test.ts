// __tests__/unit/blogRoute.test.ts
// Covers the Maison Journal API route: admin-only writes, bounded pagination
// with X-Total-Count, the published-only filter for public surfaces, the
// duplicate-id retry on POST, and status propagation through PATCH.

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
    json: async () => ({ error: "Blog API failed" }),
  })),
}));

jest.mock("@/lib/prisma", () => ({
  prisma: {
    blogPost: {
      count: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      upsert: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { GET, POST, PATCH, DELETE } from "@/app/api/blog/route";

const blogPostMock = prisma.blogPost as unknown as {
  count: jest.Mock;
  findMany: jest.Mock;
  create: jest.Mock;
  upsert: jest.Mock;
  delete: jest.Mock;
};

const mockedSession = getServerSession as jest.Mock;

function makeRequest(url: string, body?: unknown, method = "GET") {
  return {
    url,
    method,
    json: async () => body,
  } as unknown as Request;
}

const validPost = {
  title: "The Art of Cashmere",
  category: "Heritage",
  excerpt: "A study of fiber.",
  image: "https://images.unsplash.com/photo-1?w=600",
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe("GET /api/blog", () => {
  it("paginates with the default limit and exposes X-Total-Count", async () => {
    blogPostMock.count.mockResolvedValue(7);
    blogPostMock.findMany.mockResolvedValue([]);

    const res = await GET(makeRequest("http://localhost/api/blog"));

    expect(blogPostMock.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 100, skip: 0, where: {} })
    );
    expect(res.headers.get("X-Total-Count")).toBe("7");
  });

  it("caps oversized limits at 500 and honors page offsets", async () => {
    blogPostMock.count.mockResolvedValue(0);
    blogPostMock.findMany.mockResolvedValue([]);

    await GET(makeRequest("http://localhost/api/blog?limit=99999&page=3"));

    expect(blogPostMock.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 500, skip: 1000 })
    );
  });

  it("filters to published posts when status=Published is requested", async () => {
    blogPostMock.count.mockResolvedValue(0);
    blogPostMock.findMany.mockResolvedValue([]);

    await GET(makeRequest("http://localhost/api/blog?status=Published"));

    expect(blogPostMock.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: "Published" } })
    );
    expect(blogPostMock.count).toHaveBeenCalledWith({ where: { status: "Published" } });
  });
});

describe("POST /api/blog", () => {
  it("rejects unauthenticated callers", async () => {
    mockedSession.mockResolvedValue(null);

    const res = await POST(makeRequest("http://localhost/api/blog", validPost, "POST"));

    expect(res.status).toBe(401);
    expect(blogPostMock.create).not.toHaveBeenCalled();
  });

  it("creates a post defaulting to Published and purges caches", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });
    blogPostMock.create.mockResolvedValue({ id: "the-art-of-cashmere-ab12cd", ...validPost, status: "Published" });

    const res = await POST(makeRequest("http://localhost/api/blog", validPost, "POST"));

    expect(res.status).toBe(200);
    expect(blogPostMock.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "Published" }) })
    );
    expect(revalidatePath).toHaveBeenCalledWith("/blog");
  });

  it("retries with a new id on a duplicate-id collision", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });
    const collision = Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
    blogPostMock.create
      .mockRejectedValueOnce(collision)
      .mockResolvedValueOnce({ id: "retried", ...validPost });

    const res = await POST(makeRequest("http://localhost/api/blog", validPost, "POST"));

    expect(res.status).toBe(200);
    expect(blogPostMock.create).toHaveBeenCalledTimes(2);
  });

  it("returns 409 when every retry collides", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });
    const collision = Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
    blogPostMock.create.mockRejectedValue(collision);

    const res = await POST(makeRequest("http://localhost/api/blog", validPost, "POST"));

    expect(res.status).toBe(409);
    expect(blogPostMock.create).toHaveBeenCalledTimes(3);
  });
});

describe("PATCH /api/blog", () => {
  it("rejects unauthenticated callers", async () => {
    mockedSession.mockResolvedValue({ user: { role: "customer" } });

    const res = await PATCH(
      makeRequest("http://localhost/api/blog", { id: "post-1", title: "New" }, "PATCH")
    );

    expect(res.status).toBe(401);
    expect(blogPostMock.upsert).not.toHaveBeenCalled();
  });

  it("propagates the status change through the upsert", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });
    blogPostMock.upsert.mockResolvedValue({ id: "post-1", status: "Draft" });

    const res = await PATCH(
      makeRequest("http://localhost/api/blog", { id: "post-1", status: "Draft" }, "PATCH")
    );

    expect(res.status).toBe(200);
    expect(blogPostMock.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({ status: "Draft" }),
      })
    );
  });
});

describe("DELETE /api/blog", () => {
  it("rejects unauthenticated callers", async () => {
    mockedSession.mockResolvedValue(null);

    const res = await DELETE(makeRequest("http://localhost/api/blog?id=post-1"));

    expect(res.status).toBe(401);
    expect(blogPostMock.delete).not.toHaveBeenCalled();
  });

  it("requires an id", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });

    const res = await DELETE(makeRequest("http://localhost/api/blog"));

    expect(res.status).toBe(400);
  });

  it("deletes by id when authenticated", async () => {
    mockedSession.mockResolvedValue({ user: { role: "admin" } });
    blogPostMock.delete.mockResolvedValue({ id: "post-1" });

    const res = await DELETE(makeRequest("http://localhost/api/blog?id=post-1"));

    expect(res.status).toBe(200);
    expect(blogPostMock.delete).toHaveBeenCalledWith({ where: { id: "post-1" } });
  });
});
