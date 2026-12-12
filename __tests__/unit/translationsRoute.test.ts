// __tests__/unit/translationsRoute.test.ts
// Verifies that the Content Translations API accepts the buyer-configured
// custom languages (from StoreSetting.languageConfig) alongside the built-in
// bn/ar, and still rejects unknown codes and English (base) values.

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

jest.mock("next/cache", () => ({
  revalidateTag: jest.fn(),
}));

jest.mock("@/lib/prisma", () => ({
  prisma: {
    storeSetting: { findUnique: jest.fn(), update: jest.fn() },
    faq: { findUnique: jest.fn(), update: jest.fn() },
  },
}));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";

import { PUT as translationsPut } from "@/app/api/admin/translations/route";

const getServerSessionMock = getServerSession as jest.Mock;

interface PrismaMock {
  storeSetting: { findUnique: jest.Mock; update: jest.Mock };
  faq: { findUnique: jest.Mock; update: jest.Mock };
}
const prismaMock = prisma as unknown as PrismaMock;

function adminSession() {
  return { user: { id: "admin-1", email: "admin@test.com", role: "admin" } };
}

function jsonRequest(body: unknown) {
  return { json: async () => body } as unknown as Request;
}

describe("PUT /api/admin/translations - custom languages", () => {
  beforeEach(() => {
    getServerSessionMock.mockReset().mockResolvedValue(adminSession());
    prismaMock.storeSetting.findUnique.mockReset();
    prismaMock.storeSetting.update.mockReset();
    prismaMock.faq.findUnique.mockReset();
    prismaMock.faq.update.mockReset();
  });

  it("accepts a configured custom language and merges into translations", async () => {
    prismaMock.storeSetting.findUnique.mockResolvedValue({
      languageConfig: {
        customLanguages: [{ code: "hi", label: "Hindi", flag: "🇮🇳", dir: "ltr" }],
      },
    });
    prismaMock.faq.findUnique.mockResolvedValue({ translations: { bn: { question: "বাংলা" } } });
    prismaMock.faq.update.mockResolvedValue({
      translations: {
        bn: { question: "বাংলা" },
        hi: { question: "नमस्ते" },
      },
    });

    const res = await translationsPut(
      jsonRequest({
        model: "faq",
        id: "faq-1",
        language: "hi",
        values: { question: "नमस्ते" },
      })
    );

    expect(res.status).toBe(200);
    const payload = await res.json();
    expect(payload.translations.hi.question).toBe("नमस्ते");
    expect(payload.translations.bn.question).toBe("বাংলা");

    const updateArgs = prismaMock.faq.update.mock.calls[0][0];
    expect(updateArgs.data.translations.hi.question).toBe("नमस्ते");
  });

  it("accepts built-in bn without consulting custom languages", async () => {
    prismaMock.faq.findUnique.mockResolvedValue({ translations: null });
    prismaMock.faq.update.mockResolvedValue({ translations: { bn: { question: "বাংলা" } } });

    const res = await translationsPut(
      jsonRequest({
        model: "faq",
        id: "faq-1",
        language: "bn",
        values: { question: "বাংলা" },
      })
    );

    expect(res.status).toBe(200);
    expect(prismaMock.storeSetting.findUnique).not.toHaveBeenCalled();
  });

  it("rejects a language that is neither built-in nor configured", async () => {
    prismaMock.storeSetting.findUnique.mockResolvedValue({
      languageConfig: {
        customLanguages: [{ code: "hi", label: "Hindi", flag: "🇮🇳", dir: "ltr" }],
      },
    });

    const res = await translationsPut(
      jsonRequest({
        model: "faq",
        id: "faq-1",
        language: "fr",
        values: { question: "Bonjour" },
      })
    );

    expect(res.status).toBe(400);
    expect(prismaMock.faq.update).not.toHaveBeenCalled();
  });

  it("still rejects English (base) content", async () => {
    const res = await translationsPut(
      jsonRequest({
        model: "faq",
        id: "faq-1",
        language: "en",
        values: { question: "Hello" },
      })
    );

    expect(res.status).toBe(400);
    expect(prismaMock.faq.update).not.toHaveBeenCalled();
  });

  it("falls back to built-in languages when the settings row is unavailable", async () => {
    prismaMock.storeSetting.findUnique.mockRejectedValue(new Error("db down"));

    const res = await translationsPut(
      jsonRequest({
        model: "faq",
        id: "faq-1",
        language: "hi",
        values: { question: "नमस्ते" },
      })
    );

    expect(res.status).toBe(400);
  });
});
