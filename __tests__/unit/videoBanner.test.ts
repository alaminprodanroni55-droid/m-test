// __tests__/unit/videoBanner.test.ts
// Covers the craftsmanship video banner sanitization: URL scheme checks for
// the video/poster sources, nav-style href checks for the CTA link, text
// caps, and the settings API persisting clean values (invalid URLs become
// null instead of reaching the database).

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
      create: jest.fn(),
      upsert: jest.fn(),
    },
  },
}));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { PATCH } from "@/app/api/admin/settings/route";
import {
  isValidVideoBannerUrl,
  isValidVideoBannerCtaHref,
  sanitizeVideoBannerInput,
} from "@/lib/video-banner";

const getServerSessionMock = getServerSession as jest.Mock;
const prismaMock = prisma as unknown as {
  storeSetting: {
    findUnique: jest.Mock;
    create: jest.Mock;
    upsert: jest.Mock;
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
  prismaMock.storeSetting.upsert.mockResolvedValue({ id: "store-config-default" });
});

describe("isValidVideoBannerUrl", () => {
  it("accepts full http(s) media URLs", () => {
    expect(isValidVideoBannerUrl("https://cdn.supabase.co/video-banner/film.mp4")).toBe(true);
    expect(isValidVideoBannerUrl("http://example.com/poster.jpg")).toBe(true);
  });

  it("rejects script-style, scheme-relative, and malformed values", () => {
    expect(isValidVideoBannerUrl("javascript:alert(1)")).toBe(false);
    expect(isValidVideoBannerUrl("//evil.com/movie.mp4")).toBe(false);
    expect(isValidVideoBannerUrl("not a url")).toBe(false);
    expect(isValidVideoBannerUrl("")).toBe(false);
    expect(isValidVideoBannerUrl(123)).toBe(false);
  });
});

describe("isValidVideoBannerCtaHref", () => {
  it("accepts relative routes, anchors, and http(s) URLs", () => {
    expect(isValidVideoBannerCtaHref("/about")).toBe(true);
    expect(isValidVideoBannerCtaHref("#heritage")).toBe(true);
    expect(isValidVideoBannerCtaHref("https://example.com/atelier")).toBe(true);
  });

  it("rejects script-style and scheme-relative hrefs", () => {
    expect(isValidVideoBannerCtaHref("javascript:alert(1)")).toBe(false);
    expect(isValidVideoBannerCtaHref("//evil.com")).toBe(false);
  });
});

describe("sanitizeVideoBannerInput", () => {
  it("keeps valid fields, trims copy, and caps text length", () => {
    const clean = sanitizeVideoBannerInput({
      craftsmanshipVideoSrc: " https://cdn.example.com/film.mp4 ",
      craftsmanshipPosterSrc: "https://cdn.example.com/poster.jpg",
      craftsmanshipTitle: ` ${"x".repeat(400)} `,
      craftsmanshipCtaText: "  Discover Our Artisanal Roots  ",
      craftsmanshipCtaLink: " /about ",
    });

    expect(clean.craftsmanshipVideoSrc).toBe("https://cdn.example.com/film.mp4");
    expect(clean.craftsmanshipPosterSrc).toBe("https://cdn.example.com/poster.jpg");
    expect(clean.craftsmanshipTitle!.length).toBe(300);
    expect(clean.craftsmanshipCtaText).toBe("Discover Our Artisanal Roots");
    expect(clean.craftsmanshipCtaLink).toBe("/about");
  });

  it("turns invalid URLs into null so the field reads as unset", () => {
    const clean = sanitizeVideoBannerInput({
      craftsmanshipVideoSrc: "javascript:alert(1)",
      craftsmanshipPosterSrc: "//evil.com/p.jpg",
      craftsmanshipCtaLink: "javascript:alert(1)",
    });

    expect(clean.craftsmanshipVideoSrc).toBeNull();
    expect(clean.craftsmanshipPosterSrc).toBeNull();
    expect(clean.craftsmanshipCtaLink).toBeNull();
  });

  it("omits untouched fields entirely", () => {
    const clean = sanitizeVideoBannerInput({ storeName: "Maison" });
    expect(clean).toEqual({});
  });
});

describe("PATCH /api/admin/settings — video banner sanitization", () => {
  it("persists sanitized craftsmanship values", async () => {
    await PATCH(
      jsonRequest({
        craftsmanshipVideoSrc: " https://cdn.example.com/film.mp4 ",
        craftsmanshipTitle: " Heritage Craft ",
        craftsmanshipCtaLink: "/about",
      })
    );

    const args = prismaMock.storeSetting.upsert.mock.calls[0][0];
    expect(args.update.craftsmanshipVideoSrc).toBe("https://cdn.example.com/film.mp4");
    expect(args.update.craftsmanshipTitle).toBe("Heritage Craft");
    expect(args.update.craftsmanshipCtaLink).toBe("/about");
  });

  it("stores null for script-style video URLs instead of the raw string", async () => {
    await PATCH(jsonRequest({ craftsmanshipVideoSrc: "javascript:alert(1)" }));

    const args = prismaMock.storeSetting.upsert.mock.calls[0][0];
    expect(args.update.craftsmanshipVideoSrc).toBeNull();
  });

  it("stores null for unsafe CTA hrefs", async () => {
    await PATCH(jsonRequest({ craftsmanshipCtaLink: "javascript:alert(1)" }));

    const args = prismaMock.storeSetting.upsert.mock.calls[0][0];
    expect(args.update.craftsmanshipCtaLink).toBeNull();
  });
});
