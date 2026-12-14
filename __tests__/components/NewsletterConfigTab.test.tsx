// __tests__/components/NewsletterConfigTab.test.tsx
// Covers the VIP Newsletter admin tab: the optional "no voucher" selection,
// the inline Content Translations panel (language tabs, edited drafts,
// per-language PUT payloads), and honest save feedback.

import React from "react";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import NewsletterConfigTab from "@/components/admin/NewsletterConfigTab";

const showToast = jest.fn();

jest.mock("@/context/FeedbackContext", () => ({
  useFeedback: () => ({ showToast }),
}));

jest.mock("@/context/ProductsContext", () => {
  const settings = {
    languageConfig: {
      customLanguages: [{ code: "fr", label: "French", flag: "🇫🇷", dir: "ltr" }],
    },
    translations: JSON.stringify({
      bn: { newsletterTitle: "প্রথম অর্ডারে ১০% ছাড়" },
    }),
  };
  return { useOptionalStoreSettings: () => settings };
});

const buildProps = () => ({
  handleSaveStoreSettings: jest.fn((e: React.FormEvent) => e.preventDefault()),
  isSavingSettings: false,
  newsletterCouponCode: "WELCOME10",
  newsletterCtaText: "Claim Discount",
  newsletterDesc: "Join our private circle...",
  newsletterSubtitle: "La Maison VIP Privilege",
  newsletterTitle: "Unlock 10% Off Your First Order",
  setNewsletterCouponCode: jest.fn(),
  setNewsletterCtaText: jest.fn(),
  setNewsletterDesc: jest.fn(),
  setNewsletterSubtitle: jest.fn(),
  setNewsletterTitle: jest.fn(),
  coupons: [
    { id: "c-1", code: "WELCOME10", discountType: "percentage" as const, value: 10, minSubtotal: 0, createdAt: new Date() },
  ],
});

const getTranslationsPanel = (): HTMLElement =>
  screen.getByText(/Newsletter Content Translations/).closest(
    "div[class*='space-y-4 relative']"
  ) as HTMLElement;

describe("NewsletterConfigTab", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn().mockResolvedValue({ ok: true });
  });

  it("offers a no-voucher option alongside the active coupons", () => {
    const props = buildProps();
    render(<NewsletterConfigTab {...props} />);

    const select = screen.getByRole("combobox") as HTMLSelectElement;
    expect(select.value).toBe("WELCOME10");
    const options = Array.from(select.options).map((o) => o.value);
    expect(options[0]).toBe("");
    expect(options).toContain("WELCOME10");

    fireEvent.change(select, { target: { value: "" } });
    expect(props.setNewsletterCouponCode).toHaveBeenCalledWith("");
  });

  it("opens the translations panel with built-in and custom language tabs", () => {
    render(<NewsletterConfigTab {...buildProps()} />);

    expect(screen.queryByText(/Newsletter Content Translations/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByText(/Content Translations/));

    expect(screen.getByText(/Newsletter Content Translations/)).toBeInTheDocument();
    expect(screen.getByText(/Bengali/)).toBeInTheDocument();
    expect(screen.getByText(/Arabic/)).toBeInTheDocument();
    expect(screen.getByText(/French/)).toBeInTheDocument();
  });

  it("seeds drafts from stored overrides and keeps typed edits", () => {
    render(<NewsletterConfigTab {...buildProps()} />);
    fireEvent.click(screen.getByText(/Content Translations/));

    const panel = getTranslationsPanel();
    const titleInput = within(panel).getAllByRole("textbox")[0] as HTMLInputElement;
    expect(titleInput.value).toBe("প্রথম অর্ডারে ১০% ছাড়");

    fireEvent.change(titleInput, { target: { value: "নতুন শিরোনাম" } });
    expect((within(panel).getAllByRole("textbox")[0] as HTMLInputElement).value).toBe("নতুন শিরোনাম");
  });

  it("saves each edited language with the newsletter model payload", async () => {
    render(<NewsletterConfigTab {...buildProps()} />);
    fireEvent.click(screen.getByText(/Content Translations/));

    const panel = getTranslationsPanel();
    fireEvent.change(within(panel).getAllByRole("textbox")[0], { target: { value: "নতুন শিরোনাম" } });

    fireEvent.click(screen.getByText(/Save Translations/));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledTimes(1);
    });
    expect(global.fetch).toHaveBeenCalledWith("/api/admin/translations", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "newsletter",
        id: "store-config-default",
        language: "bn",
        values: {
          newsletterTitle: "নতুন শিরোনাম",
        },
      }),
    });
    await waitFor(() => {
      expect(showToast).toHaveBeenCalledWith(
        expect.stringContaining("Newsletter translations saved"),
        "success"
      );
    });
  });

  it("reports failures honestly when a language save fails", async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 });
    render(<NewsletterConfigTab {...buildProps()} />);
    fireEvent.click(screen.getByText(/Content Translations/));

    const panel = getTranslationsPanel();
    fireEvent.change(within(panel).getAllByRole("textbox")[0], { target: { value: "নতুন শিরোনাম" } });
    fireEvent.click(screen.getByText(/Save Translations/));

    await waitFor(() => {
      expect(showToast).toHaveBeenCalledWith(
        expect.stringContaining("failed to save"),
        "error"
      );
    });
  });
});
