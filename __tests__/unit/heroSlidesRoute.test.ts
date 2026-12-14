// __tests__/unit/heroSlidesRoute.test.ts
// Covers the hero banner sanitization helpers and the /api/hero-slides route
// enforcement: http(s)-only media URLs, nav-style CTA hrefs, the slide count
// cap, and cleaned values reaching the database.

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
    heroSlide: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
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
  DEMO_HERO_SLIDES: [],
}));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { POST, PATCH } from "@/app/api/hero-slides/route";
import {
  isValidHeroCtaHref,
  isValidHeroMediaUrl,
  normalizeHeroSlideType,
} from "@/lib/hero-slides";

const getServerSessionMock = getServerSession as jest.Mock;
const prismaMock = prisma as unknown as {
  heroSlide: {
    findMany: jest.Mock;
    findUnique: jest.Mock;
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
  prismaMock.heroSlide.count.mockResolvedValue(0);
  prismaMock.heroSlide.create.mockResolvedValue({ id: "slide-1" });
  prismaMock.heroSlide.update.mockResolvedValue({ id: "slide-1" });
});

describe("hero slide validators", () => {
  it("accepts full http(s) media URLs and rejects script-style values", () => {
    expect(isValidHeroMediaUrl("https://cdn.supabase.co/hero-banner/film.mp4")).toBe(true);
    expect(isValidHeroMediaUrl("javascript:alert(1)")).toBe(false);
    expect(isValidHeroMediaUrl("//evil.com/x.jpg")).toBe(false);
    expect(isValidHeroMediaUrl("")).toBe(false);
  });

  it("accepts nav-style CTA hrefs only", () => {
    expect(isValidHeroCtaHref("/shop")).toBe(true);
    expect(isValidHeroCtaHref("#new")).toBe(true);
    expect(isValidHeroCtaHref("javascript:alert(1)")).toBe(false);
  });

  it("normalizes the slide type to image or video", () => {
    expect(normalizeHeroSlideType("video")).toBe("video");
    expect(normalizeHeroSlideType("gif")).toBe("image");
    expect(normalizeHeroSlideType(undefined)).toBe("image");
  });
});

describe("POST /api/hero-slides", () => {
  it("returns 401 for non-admin sessions", async () => {
    getServerSessionMock.mockResolvedValue({ user: { role: "customer" } });

    const res = await POST(jsonRequest({ mediaUrl: "https://x.com/a.jpg", title: "T", subtitle: "S" }));
    expect(res.status).toBe(401);
    expect(prismaMock.heroSlide.create).not.toHaveBeenCalled();
  });

  it("rejects script-style media URLs with a 400", async () => {
    const res = await POST(
      jsonRequest({ mediaUrl: "javascript:alert(1)", title: "T", subtitle: "S" })
    );

    expect(res.status).toBe(400);
    expect(prismaMock.heroSlide.create).not.toHaveBeenCalled();
  });

  it("rejects script-style CTA links with a 400", async () => {
    const res = await POST(
      jsonRequest({
        mediaUrl: "https://cdn.example.com/a.jpg",
        title: "T",
        subtitle: "S",
        ctaLink: "javascript:alert(1)",
      })
    );

    expect(res.status).toBe(400);
    expect(prismaMock.heroSlide.create).not.toHaveBeenCalled();
  });

  it("enforces the slide count cap", async () => {
    prismaMock.heroSlide.count.mockResolvedValue(20);

    const res = await POST(
      jsonRequest({ mediaUrl: "https://cdn.example.com/a.jpg", title: "T", subtitle: "S" })
    );

    expect(res.status).toBe(400);
    expect(prismaMock.heroSlide.create).not.toHaveBeenCalled();
  });

  it("persists sanitized values for a valid slide", async () => {
    const res = await POST(
      jsonRequest({
        type: "video",
        mediaUrl: " https://cdn.example.com/film.mp4 ",
        title: " Heritage Craft ",
        subtitle: " Every stitch ",
        ctaText: " Discover ",
        ctaLink: "/shop",
        order: 3,
      })
    );

    expect(res.status).toBe(200);
    const args = prismaMock.heroSlide.create.mock.calls[0][0];
    expect(args.data.mediaUrl).toBe("https://cdn.example.com/film.mp4");
    expect(args.data.title).toBe("Heritage Craft");
    expect(args.data.ctaLink).toBe("/shop");
    expect(args.data.type).toBe("video");
  });
});

describe("PATCH /api/hero-slides", () => {
  it("rejects script-style media URLs with a 400", async () => {
    const res = await PATCH(jsonRequest({ id: "slide-1", mediaUrl: "javascript:alert(1)" }));

    expect(res.status).toBe(400);
    expect(prismaMock.heroSlide.update).not.toHaveBeenCalled();
  });

  it("rejects unsafe CTA links with a 400", async () => {
    const res = await PATCH(jsonRequest({ id: "slide-1", ctaLink: "javascript:alert(1)" }));

    expect(res.status).toBe(400);
    expect(prismaMock.heroSlide.update).not.toHaveBeenCalled();
  });

  it("persists a clean order swap", async () => {
    const res = await PATCH(jsonRequest({ id: "slide-1", order: 2 }));

    expect(res.status).toBe(200);
    const args = prismaMock.heroSlide.update.mock.calls[0][0];
    expect(args.where.id).toBe("slide-1");
    expect(args.data.order).toBe(2);
  });
});
