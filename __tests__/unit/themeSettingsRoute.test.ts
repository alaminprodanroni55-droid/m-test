// __tests__/unit/themeSettingsRoute.test.ts
// Verifies the theme settings API guards: admin-only access, server-side
// sanitization of the persisted payload, string|Json column parsing, and
// default fallbacks when no theme exists in the database.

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
    storeSetting: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
  },
}));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_THEME } from "@/types/theme";

import { GET, PATCH } from "@/app/api/admin/theme-settings/route";

const getServerSessionMock = getServerSession as jest.Mock;
const prismaMock = prisma as unknown as {
  storeSetting: {
    findUnique: jest.Mock;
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
});

describe("GET /api/admin/theme-settings", () => {
  it("returns 401 for non-admin sessions", async () => {
    getServerSessionMock.mockResolvedValue({ user: { role: "customer" } });

    const res = await GET();
    expect(res.status).toBe(401);
    expect(prismaMock.storeSetting.findUnique).not.toHaveBeenCalled();
  });

  it("returns 401 for anonymous sessions", async () => {
    getServerSessionMock.mockResolvedValue(null);

    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("parses a JSON-string themeSettings column and sanitizes the response", async () => {
    prismaMock.storeSetting.findUnique.mockResolvedValue({
      id: "store-config-default",
      themeSettings: JSON.stringify({
        primaryColor: "#AABBCC",
        layout: "boxed",
        enableDarkMode: true,
        sneakyKey: "<script>",
      }),
    });

    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.primaryColor).toBe("#AABBCC");
    expect(body.layout).toBe("boxed");
    expect(body.enableDarkMode).toBe(true);
    expect(Object.keys(body)).not.toContain("sneakyKey");
  });

  it("sanitizes an object themeSettings column", async () => {
    prismaMock.storeSetting.findUnique.mockResolvedValue({
      id: "store-config-default",
      themeSettings: {
        primaryColor: "not-a-color",
        secondaryColor: "#1F2937",
      },
    });

    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.primaryColor).toBe(DEFAULT_THEME.primaryColor);
    expect(body.secondaryColor).toBe("#1F2937");
  });

  it("returns the default theme when no setting exists", async () => {
    prismaMock.storeSetting.findUnique.mockResolvedValue(null);

    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toEqual(DEFAULT_THEME);
  });

  it("returns the default theme when themeSettings is null", async () => {
    prismaMock.storeSetting.findUnique.mockResolvedValue({
      id: "store-config-default",
      themeSettings: null,
    });

    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toEqual(DEFAULT_THEME);
  });
});

describe("PATCH /api/admin/theme-settings", () => {
  it("returns 401 for non-admin sessions", async () => {
    getServerSessionMock.mockResolvedValue({ user: { role: "customer" } });

    const res = await PATCH(jsonRequest({ primaryColor: "#AABBCC" }));
    expect(res.status).toBe(401);
    expect(prismaMock.storeSetting.upsert).not.toHaveBeenCalled();
  });

  it("sanitizes the payload before upserting", async () => {
    prismaMock.storeSetting.upsert.mockResolvedValue({
      id: "store-config-default",
      themeSettings: { primaryColor: "#AABBCC" },
    });

    await PATCH(
      jsonRequest({
        primaryColor: "#AABBCC",
        secondaryColor: "javascript:alert(1)",
        layout: "mega-wide",
        enableDarkMode: "yes",
        evilKey: "<script>",
      })
    );

    expect(prismaMock.storeSetting.upsert).toHaveBeenCalledTimes(1);
    const args = prismaMock.storeSetting.upsert.mock.calls[0][0];
    expect(args.where).toEqual({ id: "store-config-default" });
    expect(args.update.themeSettings).toEqual({
      primaryColor: "#AABBCC",
      secondaryColor: DEFAULT_THEME.secondaryColor,
      accentColor: DEFAULT_THEME.accentColor,
      fontFamily: DEFAULT_THEME.fontFamily,
      layout: DEFAULT_THEME.layout,
      headerStyle: DEFAULT_THEME.headerStyle,
      buttonStyle: DEFAULT_THEME.buttonStyle,
      cardStyle: DEFAULT_THEME.cardStyle,
      enableDarkMode: DEFAULT_THEME.enableDarkMode,
      enableBackToTop: DEFAULT_THEME.enableBackToTop,
      enableStickyHeader: DEFAULT_THEME.enableStickyHeader,
    });
    expect(Object.keys(args.update.themeSettings)).not.toContain("evilKey");
    expect(args.create.themeSettings).toEqual(args.update.themeSettings);
  });

  it("trims and applies valid values", async () => {
    prismaMock.storeSetting.upsert.mockResolvedValue({
      id: "store-config-default",
      themeSettings: { primaryColor: "#AABBCC", layout: "boxed", enableDarkMode: true },
    });

    await PATCH(jsonRequest({ primaryColor: " #AABBCC ", layout: "boxed", enableDarkMode: true }));

    const args = prismaMock.storeSetting.upsert.mock.calls[0][0];
    expect(args.update.themeSettings.primaryColor).toBe("#AABBCC");
    expect(args.update.themeSettings.layout).toBe("boxed");
    expect(args.update.themeSettings.enableDarkMode).toBe(true);
  });

  it("returns the sanitized stored theme after saving", async () => {
    prismaMock.storeSetting.upsert.mockResolvedValue({
      id: "store-config-default",
      themeSettings: JSON.stringify({
        primaryColor: "#AABBCC",
        layout: "boxed",
        staleKey: true,
      }),
    });

    const res = await PATCH(jsonRequest({ primaryColor: "#AABBCC", layout: "boxed" }));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.primaryColor).toBe("#AABBCC");
    expect(body.layout).toBe("boxed");
    expect(Object.keys(body)).not.toContain("staleKey");
  });

  it("returns 500 when the database write fails", async () => {
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.storeSetting.upsert.mockRejectedValue(new Error("db down"));

    const res = await PATCH(jsonRequest({ primaryColor: "#AABBCC" }));

    expect(res.status).toBe(500);
    consoleSpy.mockRestore();
  });
});
