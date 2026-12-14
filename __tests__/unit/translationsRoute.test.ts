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
    storeOutlet: { findUnique: jest.fn(), update: jest.fn() },
    customPaymentMethod: { findUnique: jest.fn(), update: jest.fn() },
    sizeChartTemplate: { findUnique: jest.fn(), update: jest.fn() },
  },
}));

import { getServerSession } from "next-auth";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";

import { PUT as translationsPut } from "@/app/api/admin/translations/route";

const getServerSessionMock = getServerSession as jest.Mock;

interface PrismaMock {
  storeSetting: { findUnique: jest.Mock; update: jest.Mock };
  faq: { findUnique: jest.Mock; update: jest.Mock };
  storeOutlet: { findUnique: jest.Mock; update: jest.Mock };
  customPaymentMethod: { findUnique: jest.Mock; update: jest.Mock };
  sizeChartTemplate: { findUnique: jest.Mock; update: jest.Mock };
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
    prismaMock.storeOutlet.findUnique.mockReset();
    prismaMock.storeOutlet.update.mockReset();
    (revalidateTag as jest.Mock).mockClear();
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

describe("PUT /api/admin/translations - outlet translations", () => {
  beforeEach(() => {
    getServerSessionMock.mockReset().mockResolvedValue(adminSession());
    prismaMock.storeOutlet.findUnique.mockReset();
    prismaMock.storeOutlet.update.mockReset();
    (revalidateTag as jest.Mock).mockClear();
  });

  it("merges the language entry into the outlet row and revalidates the outlets tag", async () => {
    prismaMock.storeOutlet.findUnique.mockResolvedValue({
      id: "outlet-1",
      translations: { ar: { name: "ميزون" } },
    });
    prismaMock.storeOutlet.update.mockResolvedValue({
      translations: {
        ar: { name: "ميزون" },
        bn: { name: "মেসন গুলশান", city: "ঢাকা", address: "রোড ১১" },
      },
    });

    const res = await translationsPut(
      jsonRequest({
        model: "outlet",
        id: "outlet-1",
        language: "bn",
        values: { name: "মেসন গুলশান", city: "ঢাকা", address: "রোড ১১" },
      })
    );

    expect(res.status).toBe(200);
    const payload = await res.json();
    expect(payload.ok).toBe(true);
    expect(payload.translations.bn.name).toBe("মেসন গুলশান");
    expect(payload.translations.ar.name).toBe("ميزون");

    expect(prismaMock.storeOutlet.findUnique).toHaveBeenCalledWith({ where: { id: "outlet-1" } });
    const updateArgs = prismaMock.storeOutlet.update.mock.calls[0][0];
    expect(updateArgs.where).toEqual({ id: "outlet-1" });
    expect(updateArgs.data.translations).toEqual({
      ar: { name: "ميزون" },
      bn: { name: "মেসন গুলশান", city: "ঢাকা", address: "রোড ১১" },
    });
    expect(revalidateTag).toHaveBeenCalledWith("outlets");
  });

  it("drops fields outside the outlet whitelist before writing", async () => {
    prismaMock.storeOutlet.findUnique.mockResolvedValue({ id: "outlet-1", translations: null });
    prismaMock.storeOutlet.update.mockResolvedValue({ translations: { bn: { name: "মেসন" } } });

    const res = await translationsPut(
      jsonRequest({
        model: "outlet",
        id: "outlet-1",
        language: "bn",
        values: { name: "মেসন", lat: "23.79", hacker: "x" } as Record<string, string>,
      })
    );

    expect(res.status).toBe(200);
    const updateArgs = prismaMock.storeOutlet.update.mock.calls[0][0];
    expect(updateArgs.data.translations).toEqual({ bn: { name: "মেসন" } });
  });

  it("returns 404 when the outlet row does not exist", async () => {
    prismaMock.storeOutlet.findUnique.mockResolvedValue(null);

    const res = await translationsPut(
      jsonRequest({
        model: "outlet",
        id: "missing-outlet",
        language: "bn",
        values: { name: "মেসন" },
      })
    );

    expect(res.status).toBe(404);
    expect(prismaMock.storeOutlet.update).not.toHaveBeenCalled();
  });
});

describe("PUT /api/admin/translations - gatewayConfig merges per field", () => {
  beforeEach(() => {
    getServerSessionMock.mockReset().mockResolvedValue(adminSession());
    prismaMock.storeSetting.findUnique.mockReset();
    prismaMock.storeSetting.update.mockReset();
    (revalidateTag as jest.Mock).mockClear();
  });

  it("merges gateway fields into the language entry without wiping other sections", async () => {
    prismaMock.storeSetting.findUnique.mockResolvedValue({
      translations: { bn: { footerBrandDesc: "Heritage goods" } },
    });
    prismaMock.storeSetting.update.mockResolvedValue({
      translations: {
        bn: {
          footerBrandDesc: "Heritage goods",
          onlinePaymentTitle: "কার্ড ও অনলাইন পেমেন্ট",
        },
      },
    });

    const res = await translationsPut(
      jsonRequest({
        model: "gatewayConfig",
        id: "store-config-default",
        language: "bn",
        values: { onlinePaymentTitle: "কার্ড ও অনলাইন পেমেন্ট" },
      })
    );

    expect(res.status).toBe(200);
    const payload = await res.json();
    expect(payload.translations.bn.onlinePaymentTitle).toBe("কার্ড ও অনলাইন পেমেন্ট");
    expect(payload.translations.bn.footerBrandDesc).toBe("Heritage goods");

    const updateArgs = prismaMock.storeSetting.update.mock.calls[0][0];
    expect(updateArgs.where).toEqual({ id: "store-config-default" });
    expect(updateArgs.data.translations.bn).toEqual({
      footerBrandDesc: "Heritage goods",
      onlinePaymentTitle: "কার্ড ও অনলাইন পেমেন্ট",
    });
  });

  it("drops fields outside the gatewayConfig whitelist", async () => {
    prismaMock.storeSetting.findUnique.mockResolvedValue({ translations: null });
    prismaMock.storeSetting.update.mockResolvedValue({
      translations: { bn: { onlinePaymentTitle: "Pay" } },
    });

    const res = await translationsPut(
      jsonRequest({
        model: "gatewayConfig",
        id: "store-config-default",
        language: "bn",
        values: { onlinePaymentTitle: "Pay", footerBrandDesc: "rogue" } as Record<string, string>,
      })
    );

    expect(res.status).toBe(200);
    const updateArgs = prismaMock.storeSetting.update.mock.calls[0][0];
    expect(updateArgs.data.translations).toEqual({ bn: { onlinePaymentTitle: "Pay" } });
  });
});

describe("PUT /api/admin/translations - trustBadges merges per field", () => {
  beforeEach(() => {
    getServerSessionMock.mockReset().mockResolvedValue(adminSession());
    prismaMock.storeSetting.findUnique.mockReset();
    prismaMock.storeSetting.update.mockReset();
    (revalidateTag as jest.Mock).mockClear();
  });

  it("stores the serialized badge array without wiping other sections", async () => {
    const badgeConfig = JSON.stringify([{ label: "নিরাপদ চেকআউট", description: "২৫৬-বিট এনক্রিপশন" }]);
    prismaMock.storeSetting.findUnique.mockResolvedValue({
      translations: { bn: { footerBrandDesc: "Heritage goods" } },
    });
    prismaMock.storeSetting.update.mockResolvedValue({
      translations: {
        bn: {
          footerBrandDesc: "Heritage goods",
          trustBadgesConfig: badgeConfig,
        },
      },
    });

    const res = await translationsPut(
      jsonRequest({
        model: "trustBadges",
        id: "store-config-default",
        language: "bn",
        values: { trustBadgesConfig: badgeConfig },
      })
    );

    expect(res.status).toBe(200);
    const payload = await res.json();
    expect(payload.translations.bn.trustBadgesConfig).toBe(badgeConfig);
    expect(payload.translations.bn.footerBrandDesc).toBe("Heritage goods");

    const updateArgs = prismaMock.storeSetting.update.mock.calls[0][0];
    expect(updateArgs.where).toEqual({ id: "store-config-default" });
    expect(updateArgs.data.translations.bn).toEqual({
      footerBrandDesc: "Heritage goods",
      trustBadgesConfig: badgeConfig,
    });
  });

  it("drops fields outside the trustBadges whitelist", async () => {
    prismaMock.storeSetting.findUnique.mockResolvedValue({ translations: null });
    prismaMock.storeSetting.update.mockResolvedValue({
      translations: { ar: { trustBadgesConfig: "[]" } },
    });

    const res = await translationsPut(
      jsonRequest({
        model: "trustBadges",
        id: "store-config-default",
        language: "ar",
        values: { trustBadgesConfig: "[]", flashTitle: "rogue" } as Record<string, string>,
      })
    );

    expect(res.status).toBe(200);
    const updateArgs = prismaMock.storeSetting.update.mock.calls[0][0];
    expect(updateArgs.data.translations).toEqual({ ar: { trustBadgesConfig: "[]" } });
  });
});

describe("PUT /api/admin/translations - paymentMethod translations", () => {
  beforeEach(() => {
    getServerSessionMock.mockReset().mockResolvedValue(adminSession());
    prismaMock.customPaymentMethod.findUnique.mockReset();
    prismaMock.customPaymentMethod.update.mockReset();
    (revalidateTag as jest.Mock).mockClear();
  });

  it("replaces the language entry on the payment method row", async () => {
    prismaMock.customPaymentMethod.findUnique.mockResolvedValue({
      id: "gw-1",
      translations: { bn: { name: "বিকাশ" } },
    });
    prismaMock.customPaymentMethod.update.mockResolvedValue({
      translations: {
        bn: {
          name: "বিকাশ",
          instructions: JSON.stringify([{ type: "title", content: "পেমেন্ট নির্দেশনা" }]),
        },
      },
    });

    const res = await translationsPut(
      jsonRequest({
        model: "paymentMethod",
        id: "gw-1",
        language: "bn",
        values: {
          name: "বিকাশ",
          instructions: JSON.stringify([{ type: "title", content: "পেমেন্ট নির্দেশনা" }]),
        },
      })
    );

    expect(res.status).toBe(200);
    const payload = await res.json();
    expect(payload.translations.bn.name).toBe("বিকাশ");

    const updateArgs = prismaMock.customPaymentMethod.update.mock.calls[0][0];
    expect(updateArgs.where).toEqual({ id: "gw-1" });
    expect(updateArgs.data.translations.bn.name).toBe("বিকাশ");
  });

  it("drops fields outside the paymentMethod whitelist", async () => {
    prismaMock.customPaymentMethod.findUnique.mockResolvedValue({ id: "gw-1", translations: null });
    prismaMock.customPaymentMethod.update.mockResolvedValue({
      translations: { ar: { name: "Zelle" } },
    });

    const res = await translationsPut(
      jsonRequest({
        model: "paymentMethod",
        id: "gw-1",
        language: "ar",
        values: { name: "Zelle", accountInfo: "rogue" } as Record<string, string>,
      })
    );

    expect(res.status).toBe(200);
    const updateArgs = prismaMock.customPaymentMethod.update.mock.calls[0][0];
    expect(updateArgs.data.translations).toEqual({ ar: { name: "Zelle" } });
  });

  it("returns 404 for an unknown payment method id", async () => {
    prismaMock.customPaymentMethod.findUnique.mockResolvedValue(null);

    const res = await translationsPut(
      jsonRequest({
        model: "paymentMethod",
        id: "missing",
        language: "bn",
        values: { name: "x" },
      })
    );

    expect(res.status).toBe(404);
    expect(prismaMock.customPaymentMethod.update).not.toHaveBeenCalled();
  });
});

describe("PUT /api/admin/translations - sizeChart translations", () => {
  beforeEach(() => {
    getServerSessionMock.mockReset().mockResolvedValue(adminSession());
    prismaMock.sizeChartTemplate.findUnique.mockReset();
    prismaMock.sizeChartTemplate.update.mockReset();
    (revalidateTag as jest.Mock).mockClear();
  });

  it("replaces the language entry on the size chart row", async () => {
    prismaMock.sizeChartTemplate.findUnique.mockResolvedValue({
      id: "sc-1",
      translations: { bn: { instructions: "পুরনো নির্দেশনা" } },
    });
    prismaMock.sizeChartTemplate.update.mockResolvedValue({
      translations: { bn: { instructions: "মাপার নিয়ম" } },
    });

    const res = await translationsPut(
      jsonRequest({
        model: "sizeChart",
        id: "sc-1",
        language: "bn",
        values: { instructions: "মাপার নিয়ম" },
      })
    );

    expect(res.status).toBe(200);
    const payload = await res.json();
    expect(payload.translations.bn.instructions).toBe("মাপার নিয়ম");

    const updateArgs = prismaMock.sizeChartTemplate.update.mock.calls[0][0];
    expect(updateArgs.where).toEqual({ id: "sc-1" });
    expect(updateArgs.data.translations.bn.instructions).toBe("মাপার নিয়ম");
  });

  it("drops fields outside the sizeChart whitelist", async () => {
    prismaMock.sizeChartTemplate.findUnique.mockResolvedValue({ id: "sc-1", translations: null });
    prismaMock.sizeChartTemplate.update.mockResolvedValue({
      translations: { ar: { instructions: "كيفية القياس" } },
    });

    const res = await translationsPut(
      jsonRequest({
        model: "sizeChart",
        id: "sc-1",
        language: "ar",
        values: { instructions: "كيفية القياس", name: "rogue" } as Record<string, string>,
      })
    );

    expect(res.status).toBe(200);
    const updateArgs = prismaMock.sizeChartTemplate.update.mock.calls[0][0];
    expect(updateArgs.data.translations).toEqual({ ar: { instructions: "كيفية القياس" } });
  });

  it("returns 404 for an unknown size chart id", async () => {
    prismaMock.sizeChartTemplate.findUnique.mockResolvedValue(null);

    const res = await translationsPut(
      jsonRequest({
        model: "sizeChart",
        id: "missing",
        language: "bn",
        values: { instructions: "x" },
      })
    );

    expect(res.status).toBe(404);
    expect(prismaMock.sizeChartTemplate.update).not.toHaveBeenCalled();
  });
});
