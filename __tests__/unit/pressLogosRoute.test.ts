// __tests__/unit/pressLogosRoute.test.ts
// Covers the press partner sanitization helpers and the /api/press-logos
// route enforcement: http(s)-only logo URLs, nav-style redirect links, the
// partner count cap, and cleaned values reaching the database.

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
    pressLogo: {
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
      count: jest.fn(),
    },
  },
}));

jest.mock("@/lib/error-handler", () => ({
  handleApiError: jest.fn(() => ({
    status: 500,
    json: async () => ({ error: "handled" }),
  })),
}));

jest.mock("@/lib/demoData", () => ({
  DEMO_PRESS_LOGOS: [],
}));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { DELETE, PATCH, POST } from "@/app/api/press-logos/route";
import {
  isValidPressLinkUrl,
  isValidPressLogoUrl,
  pressNameOrEmpty,
} from "@/lib/press-logos";

const getServerSessionMock = getServerSession as jest.Mock;
const prismaMock = prisma as unknown as {
  pressLogo: {
    findMany: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    deleteMany: jest.Mock;
    count: jest.Mock;
  };
};

function adminSession() {
  return { user: { id: "admin-1", email: "admin@test.com", role: "admin" } };
}

function jsonRequest(body: unknown) {
  return { json: async () => body } as unknown as Request;
}

beforeEach(() => {
  jest.clearAllMocks();
  getServerSessionMock.mockResolvedValue(adminSession());
  prismaMock.pressLogo.count.mockResolvedValue(0);
  prismaMock.pressLogo.create.mockResolvedValue({ id: "press-1" });
  prismaMock.pressLogo.update.mockResolvedValue({ id: "press-1" });
  prismaMock.pressLogo.deleteMany.mockResolvedValue({ count: 1 });
});

describe("press logo validators", () => {
  it("accepts full http(s) logo URLs and rejects script-style values", () => {
    expect(isValidPressLogoUrl("https://cdn.supabase.co/press-logos/verve.png")).toBe(true);
    expect(isValidPressLogoUrl("javascript:alert(1)")).toBe(false);
    expect(isValidPressLogoUrl("//evil.com/logo.png")).toBe(false);
    expect(isValidPressLogoUrl("")).toBe(false);
    expect(isValidPressLogoUrl(42)).toBe(false);
  });

  it("accepts nav-style redirect links only and tolerates empty values", () => {
    expect(isValidPressLinkUrl("/shop")).toBe(true);
    expect(isValidPressLinkUrl("https://press.example.com/feature")).toBe(true);
    expect(isValidPressLinkUrl("")).toBe(true);
    expect(isValidPressLinkUrl(null)).toBe(true);
    expect(isValidPressLinkUrl("javascript:alert(1)")).toBe(false);
    expect(isValidPressLinkUrl("//evil.com/article")).toBe(false);
  });

  it("trims and caps partner names", () => {
    expect(pressNameOrEmpty("  Verve Journal  ")).toBe("Verve Journal");
    expect(pressNameOrEmpty("x".repeat(500))).toHaveLength(200);
    expect(pressNameOrEmpty(123)).toBe("");
  });
});

describe("POST /api/press-logos", () => {
  it("returns 401 for non-admin sessions", async () => {
    getServerSessionMock.mockResolvedValue({ user: { role: "customer" } });

    const res = await POST(jsonRequest({ name: "Verve Journal" }));
    expect(res.status).toBe(401);
    expect(prismaMock.pressLogo.create).not.toHaveBeenCalled();
  });

  it("rejects script-style logo URLs with a 400", async () => {
    const res = await POST(jsonRequest({ name: "Verve", logoUrl: "javascript:alert(1)" }));

    expect(res.status).toBe(400);
    expect(prismaMock.pressLogo.create).not.toHaveBeenCalled();
  });

  it("rejects unsafe redirect links with a 400", async () => {
    const res = await POST(jsonRequest({ name: "Verve", linkUrl: "javascript:alert(1)" }));

    expect(res.status).toBe(400);
    expect(prismaMock.pressLogo.create).not.toHaveBeenCalled();
  });

  it("enforces the partner count cap", async () => {
    prismaMock.pressLogo.count.mockResolvedValue(20);

    const res = await POST(jsonRequest({ name: "Verve Journal" }));

    expect(res.status).toBe(400);
    expect(prismaMock.pressLogo.create).not.toHaveBeenCalled();
  });

  it("persists sanitized values for a valid partner", async () => {
    const res = await POST(
      jsonRequest({
        name: "  Verve Journal  ",
        logoUrl: " https://cdn.example.com/press-logos/verve.png ",
        linkUrl: "https://press.example.com/feature",
        order: 3,
      })
    );

    expect(res.status).toBe(200);
    const args = prismaMock.pressLogo.create.mock.calls[0][0];
    expect(args.data.name).toBe("Verve Journal");
    expect(args.data.logoUrl).toBe("https://cdn.example.com/press-logos/verve.png");
    expect(args.data.linkUrl).toBe("https://press.example.com/feature");
    expect(args.data.order).toBe(3);
  });
});

describe("PATCH /api/press-logos", () => {
  it("returns 401 for non-admin sessions", async () => {
    getServerSessionMock.mockResolvedValue({ user: { role: "customer" } });

    const res = await PATCH(jsonRequest({ id: "press-1", name: "Verve" }));
    expect(res.status).toBe(401);
    expect(prismaMock.pressLogo.update).not.toHaveBeenCalled();
  });

  it("rejects unsafe logo URLs with a 400", async () => {
    const res = await PATCH(jsonRequest({ id: "press-1", logoUrl: "javascript:alert(1)" }));

    expect(res.status).toBe(400);
    expect(prismaMock.pressLogo.update).not.toHaveBeenCalled();
  });

  it("rejects unsafe redirect links with a 400", async () => {
    const res = await PATCH(jsonRequest({ id: "press-1", linkUrl: "javascript:alert(1)" }));

    expect(res.status).toBe(400);
    expect(prismaMock.pressLogo.update).not.toHaveBeenCalled();
  });

  it("persists a clean order swap", async () => {
    const res = await PATCH(jsonRequest({ id: "press-1", order: 2 }));

    expect(res.status).toBe(200);
    const args = prismaMock.pressLogo.update.mock.calls[0][0];
    expect(args.where.id).toBe("press-1");
    expect(args.data.order).toBe(2);
  });

  it("persists sanitized edit fields", async () => {
    const res = await PATCH(
      jsonRequest({ id: "press-1", name: "  Haute Chronicle  ", logoUrl: null })
    );

    expect(res.status).toBe(200);
    const args = prismaMock.pressLogo.update.mock.calls[0][0];
    expect(args.data.name).toBe("Haute Chronicle");
    expect(args.data.logoUrl).toBeNull();
  });
});

describe("DELETE /api/press-logos", () => {
  it("returns 401 for non-admin sessions", async () => {
    getServerSessionMock.mockResolvedValue({ user: { role: "customer" } });

    const res = await DELETE({ url: "https://test.com/api/press-logos?id=press-1" } as Request);
    expect(res.status).toBe(401);
    expect(prismaMock.pressLogo.deleteMany).not.toHaveBeenCalled();
  });

  it("returns 400 when the id is missing", async () => {
    const res = await DELETE({ url: "https://test.com/api/press-logos" } as Request);

    expect(res.status).toBe(400);
    expect(prismaMock.pressLogo.deleteMany).not.toHaveBeenCalled();
  });

  it("deletes through deleteMany so a missing id stays safe", async () => {
    const res = await DELETE({ url: "https://test.com/api/press-logos?id=press-1" } as Request);

    expect(res.status).toBe(200);
    expect(prismaMock.pressLogo.deleteMany).toHaveBeenCalledWith({ where: { id: "press-1" } });
  });
});
