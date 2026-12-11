// __tests__/components/TranslationsTab.test.tsx
// Verifies the admin Content Translation persistence flow for the universal
// store trust badges: saved overrides must rehydrate into the editors after a
// page refresh, and editing plus saving must persist every base badge
// property (id, iconName) alongside the translated label/description.

import "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import TranslationsTab from "@/components/admin/TranslationsTab";

const baseBadges = [
  { id: "secure", iconName: "Lock", label: "Guaranteed Checkout", description: "256-bit SSL encrypted & secure", customLogoUrl: null },
  { id: "shipping", iconName: "Truck", label: "Insured Delivery", description: "Complimentary express shipping", customLogoUrl: null },
];

const navColumns = [
  { title: "Explore", links: [{ label: "Our Story", href: "/about", openInNewTab: false }] },
];

const headerNavLinks = [
  { id: "nav-1", label: "Our Story", href: "/about", openInNewTab: false, children: [] },
  { id: "nav-2", label: "Collections", href: "/shop", openInNewTab: false, children: [
    { id: "nav-2-1", label: "Men's Tailoring", href: "/shop?c=men", openInNewTab: false },
  ] },
];

function settingsRow(translations: unknown) {
  return {
    id: "store-config-default",
    footerBrandDesc: "Established on patience and precision.",
    footerCopyrightText: "reserves. All rights protected.",
    footerNavConfig: JSON.stringify(navColumns),
    headerNavConfig: JSON.stringify(headerNavLinks),
    trustBadgesConfig: JSON.stringify(baseBadges),
    craftsmanshipTitle: "Craftsmanship & Heritage",
    craftsmanshipSubtitle: "Every stitch tells a story of patience, precision, and passion.",
    craftsmanshipCtaText: "Discover Our Artisanal Roots",
    translations,
  };
}

const putCalls: Array<{ model: string; id: string; language: string; values: Record<string, string> }> = [];

jest.mock("lucide-react", () => new Proxy({}, { get: (_t, prop) => (props: Record<string, unknown>) => <span data-testid={`icon-${String(prop)}`} {...props} /> }));

function makeFetch(settings: unknown, faqList?: unknown) {
  return jest.fn(async (url: string, init?: RequestInit) => {
    if (url === "/api/admin/settings") {
      return { ok: true, json: async () => settings };
    }
    if (url.startsWith("/api/hero-slides") || url.startsWith("/api/blog") || url.startsWith("/api/products")) {
      return { ok: true, json: async () => [] };
    }
    if (url === "/api/lookbook") {
      return {
        ok: true,
        json: async () => [
          { id: "look-1", title: "Autumn Editorial", description: "A curated selection for the season.", designerNote: "Patience in every stitch." },
        ],
      };
    }
    if (url === "/api/faq") {
      return {
        ok: true,
        json: async () =>
          faqList ?? [
            { id: "faq-1", question: "What is your return policy?", answer: "Complimentary returns within 14 days." },
          ],
      };
    }
    if (url === "/api/admin/translations" && init?.method === "PUT") {
      const body = JSON.parse(String(init.body));
      putCalls.push(body);
      return { ok: true, json: async () => ({}) };
    }
    return { ok: false, json: async () => ({}) };
  });
}

async function openStoreTab(settings: unknown, tabName: string, waitText: string) {
  global.fetch = makeFetch(settings) as unknown as typeof fetch;
  render(<TranslationsTab />);
  fireEvent.click(screen.getByRole("button", { name: tabName }));
  await screen.findAllByText(waitText);
}

describe("TranslationsTab store trust badges persistence", () => {
  beforeEach(() => {
    putCalls.length = 0;
  });

  it("shows saved Bengali badge overrides again after a page refresh", async () => {
    const saved = {
      bn: {
        trustBadgesConfig: JSON.stringify([
          { id: "secure", iconName: "Lock", label: "নিশ্চিত চেকআউট", description: "২৫৬-বিট এনক্রিপ্টেড", customLogoUrl: null },
          { id: "shipping", iconName: "Truck", label: "বিমাবদ্ধ ডেলিভারি", description: "বিনামূল্যে এক্সপ্রেস শিপিং", customLogoUrl: null },
        ]),
      },
    };
    await openStoreTab(settingsRow(saved), "Trust Badges", "Universal Store Trust Badges");

    expect(screen.getByDisplayValue("নিশ্চিত চেকআউট")).toBeInTheDocument();
    expect(screen.getByDisplayValue("২৫৬-বিট এনক্রিপ্টেড")).toBeInTheDocument();
    expect(screen.getByDisplayValue("বিমাবদ্ধ ডেলিভারি")).toBeInTheDocument();
  });

  it("rehydrates saved Bengali header navigation labels after a page refresh", async () => {
    const saved = {
      bn: {
        headerNavConfig: JSON.stringify([
          { id: "nav-1", label: "আমাদের গল্প", href: "/about", openInNewTab: false, children: [] },
          { id: "nav-2", label: "সংগ্রহ", href: "/shop", openInNewTab: false, children: [
            { id: "nav-2-1", label: "পুরুষদের পোশাক", href: "/shop?c=men", openInNewTab: false },
          ] },
        ]),
      },
    };
    await openStoreTab(settingsRow(saved), "Header Navigation", "Header & Mobile Navigation (With Sub-Menus)");

    expect(screen.getByDisplayValue("আমাদের গল্প")).toBeInTheDocument();
    expect(screen.getByDisplayValue("সংগ্রহ")).toBeInTheDocument();
    expect(screen.getByDisplayValue("পুরুষদের পোশাক")).toBeInTheDocument();
  });

  it("lists lookbook editorials in the Maison Lookbook tab with base text placeholders", async () => {
    global.fetch = makeFetch({}) as unknown as typeof fetch;
    render(<TranslationsTab />);
    fireEvent.click(screen.getByRole("button", { name: "Maison Lookbook" }));
    await screen.findAllByText("Designer Note / Quote");

    expect(screen.getByRole("option", { name: "Autumn Editorial" })).toBeInTheDocument();
    expect(screen.getAllByPlaceholderText("Autumn Editorial").length).toBe(2);
    expect(screen.getAllByPlaceholderText("A curated selection for the season.").length).toBe(2);
    expect(screen.getAllByPlaceholderText("Patience in every stitch.").length).toBe(2);
  });

  it("lists FAQs in the FAQ tab with base text placeholders", async () => {
    global.fetch = makeFetch({}) as unknown as typeof fetch;
    render(<TranslationsTab />);
    fireEvent.click(screen.getByRole("button", { name: "FAQ" }));
    await screen.findAllByText("Question");

    expect(screen.getByRole("option", { name: "What is your return policy?" })).toBeInTheDocument();
    expect(screen.getAllByPlaceholderText("What is your return policy?").length).toBe(2);
    expect(screen.getAllByPlaceholderText("Complimentary returns within 14 days.").length).toBe(2);
  });

  it("exposes video banner title/subtitle/button fields with base text placeholders", async () => {
    await openStoreTab(settingsRow({}), "Video Banner", "Video Banner Title");

    expect(screen.getAllByText("Video Banner Title").length).toBe(2);
    expect(screen.getAllByText("Video Banner Subtitle").length).toBe(2);
    expect(screen.getAllByText("Video Banner Button Text").length).toBe(2);
    expect(screen.getAllByPlaceholderText("Craftsmanship & Heritage").length).toBeGreaterThan(0);
    expect(screen.getAllByPlaceholderText("Discover Our Artisanal Roots").length).toBeGreaterThan(0);
  });

  it("shows saved Bengali FAQ overrides again after a page refresh", async () => {
    const savedFaqs = [
      {
        id: "faq-1",
        question: "What is your return policy?",
        answer: "Complimentary returns within 14 days.",
        translations: {
          bn: { question: "\u09b0\u09bf\u099f\u09be\u09b0\u09cd\u09a8 \u09aa\u09c9\u09b2\u09bf\u09b8\u09bf \u0995\u09c0?", answer: "\u09e7\u09ea \u09a6\u09bf\u09a8\u09c7\u09b0 \u09ae\u09a7\u09cd\u09af\u09c7 \u09ab\u09cd\u09b0\u09c0 \u09b0\u09bf\u099f\u09be\u09b0\u09cd\u09a8\u0964" },
        },
      },
    ];
    global.fetch = makeFetch({}, savedFaqs) as unknown as typeof fetch;
    render(<TranslationsTab />);
    fireEvent.click(screen.getByRole("button", { name: "FAQ" }));
    await screen.findAllByText("Question");

    expect(screen.getByDisplayValue("\u09b0\u09bf\u099f\u09be\u09b0\u09cd\u09a8 \u09aa\u09c9\u09b2\u09bf\u09b8\u09bf \u0995\u09c0?")).toBeInTheDocument();
    expect(screen.getByDisplayValue("\u09e7\u09ea \u09a6\u09bf\u09a8\u09c7\u09b0 \u09ae\u09a7\u09cd\u09af\u09c7 \u09ab\u09cd\u09b0\u09c0 \u09b0\u09bf\u099f\u09be\u09b0\u09cd\u09a8\u0964")).toBeInTheDocument();
  });

  it("saves typed Bengali FAQ texts with the faq model and row id", async () => {
    global.fetch = makeFetch({}) as unknown as typeof fetch;
    render(<TranslationsTab />);
    fireEvent.click(screen.getByRole("button", { name: "FAQ" }));
    await screen.findAllByText("Question");

    const bnQuestion = screen.getAllByPlaceholderText("What is your return policy?")[0];
    fireEvent.change(bnQuestion, { target: { value: "\u09b0\u09bf\u099f\u09be\u09b0\u09cd\u09a8 \u09aa\u09c9\u09b2\u09bf\u09b8\u09bf \u0995\u09c0?" } });

    fireEvent.click(screen.getByRole("button", { name: "Save Translations" }));
    await waitFor(() => expect(putCalls.length).toBe(2));

    const bnCall = putCalls.find((c) => c.language === "bn")!;
    expect(bnCall.model).toBe("faq");
    expect(bnCall.id).toBe("faq-1");
    expect(bnCall.values.question).toBe("\u09b0\u09bf\u099f\u09be\u09b0\u09cd\u09a8 \u09aa\u09c9\u09b2\u09bf\u09b8\u09bf \u0995\u09c0?");
  });

  it("saves typed Bengali badge labels for both languages, preserving ids and icons", async () => {
    await openStoreTab(settingsRow({}), "Trust Badges", "Universal Store Trust Badges");

    const bnTitle = screen.getAllByPlaceholderText("Guaranteed Checkout")[0];
    fireEvent.change(bnTitle, { target: { value: "নিশ্চিত চেকআউট" } });

    fireEvent.click(screen.getByRole("button", { name: "Save Translations" }));
    await waitFor(() => expect(putCalls.length).toBe(2));

    const bnCall = putCalls.find((c) => c.language === "bn")!;
    expect(bnCall.model).toBe("trustBadges");
    const parsed = JSON.parse(bnCall.values.trustBadgesConfig);
    expect(parsed[0].label).toBe("নিশ্চিত চেকআউট");
    expect(parsed[0].id).toBe("secure");
    expect(parsed[0].iconName).toBe("Lock");
    expect(parsed[1].label).toBe("Insured Delivery");
  });
});
