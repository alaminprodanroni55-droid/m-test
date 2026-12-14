// __tests__/components/CraftsmanshipTab.test.tsx
// Covers the Video Banner admin tab: URL validation that blocks unsafe
// saves, the inline Content Translations panel (language tabs, seeded
// drafts, per-language PUT payloads), and the "Unsaved Changes" badge.

import React from "react";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import CraftsmanshipTab from "@/components/admin/CraftsmanshipTab";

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
      bn: { craftsmanshipTitle: "শিল্পকৌশল ও ঐতিহ্য" },
    }),
  };
  return { useOptionalStoreSettings: () => settings };
});

const buildProps = () => ({
  craftsmanshipCtaLink: "/about",
  craftsmanshipCtaText: "Discover Our Artisanal Roots",
  craftsmanshipPosterSrc: "https://cdn.example.com/poster.jpg",
  craftsmanshipSubtitle: "Every stitch tells a story...",
  craftsmanshipTitle: "Craftsmanship & Heritage",
  craftsmanshipVideoSrc: "https://cdn.example.com/film.mp4",
  handleSaveStoreSettings: jest.fn((e: React.FormEvent) => e.preventDefault()),
  isCraftsmanshipDirty: false,
  isSavingSettings: false,
  setCraftsmanshipCtaLink: jest.fn(),
  setCraftsmanshipCtaText: jest.fn(),
  setCraftsmanshipPosterSrc: jest.fn(),
  setCraftsmanshipSubtitle: jest.fn(),
  setCraftsmanshipTitle: jest.fn(),
  setCraftsmanshipVideoSrc: jest.fn(),
});

const getTranslationsPanel = (): HTMLElement =>
  screen.getByText(/Video Banner Content Translations/).closest(
    "div[class*='space-y-4 relative']"
  ) as HTMLElement;

beforeEach(() => {
  jest.clearAllMocks();
  global.fetch = jest.fn().mockResolvedValue({ ok: true });
});

describe("CraftsmanshipTab", () => {
  it("renders the banner form fields and save button", () => {
    render(<CraftsmanshipTab {...buildProps()} />);

    expect(screen.getByDisplayValue("https://cdn.example.com/film.mp4")).toBeInTheDocument();
    expect(screen.getByDisplayValue("https://cdn.example.com/poster.jpg")).toBeInTheDocument();
    expect(screen.getByDisplayValue("/about")).toBeInTheDocument();
    expect(screen.getByText(/Save Video Banner Settings/)).toBeInTheDocument();
  });

  it("blocks the save and toasts when the video URL is not http(s)", () => {
    const props = { ...buildProps(), craftsmanshipVideoSrc: "javascript:alert(1)" };
    render(<CraftsmanshipTab {...props} />);

    fireEvent.click(screen.getByText(/Save Video Banner Settings/));

    expect(showToast).toHaveBeenCalledWith("Video URL must be a full http(s):// link.", "error");
    expect(props.handleSaveStoreSettings).not.toHaveBeenCalled();
  });

  it("blocks the save when the CTA link is script-style", () => {
    const props = { ...buildProps(), craftsmanshipCtaLink: "javascript:alert(1)" };
    render(<CraftsmanshipTab {...props} />);

    fireEvent.click(screen.getByText(/Save Video Banner Settings/));

    expect(showToast).toHaveBeenCalledWith(
      "Button link must be a relative route (/about) or a full http(s):// URL.",
      "error"
    );
    expect(props.handleSaveStoreSettings).not.toHaveBeenCalled();
  });

  it("saves when every URL field is safe", () => {
    const props = buildProps();
    render(<CraftsmanshipTab {...props} />);

    fireEvent.click(screen.getByText(/Save Video Banner Settings/));

    expect(props.handleSaveStoreSettings).toHaveBeenCalledTimes(1);
  });

  it("shows the Unsaved Changes badge only when dirty", () => {
    const props = buildProps();
    const { rerender } = render(<CraftsmanshipTab {...props} />);

    expect(screen.queryByText(/Unsaved Changes/)).not.toBeInTheDocument();

    rerender(<CraftsmanshipTab {...props} isCraftsmanshipDirty />);
    expect(screen.getByText(/Unsaved Changes/)).toBeInTheDocument();
  });

  it("opens the translations panel with built-in and custom language tabs", () => {
    render(<CraftsmanshipTab {...buildProps()} />);

    expect(screen.queryByText(/Video Banner Content Translations/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByText(/Content Translations/));

    expect(screen.getByText(/Video Banner Content Translations/)).toBeInTheDocument();
    expect(screen.getByText(/Bengali/)).toBeInTheDocument();
    expect(screen.getByText(/Arabic/)).toBeInTheDocument();
    expect(screen.getByText(/French/)).toBeInTheDocument();
  });

  it("seeds drafts from stored overrides and saves with the videoBanner model payload", async () => {
    render(<CraftsmanshipTab {...buildProps()} />);
    fireEvent.click(screen.getByText(/Content Translations/));

    const panel = getTranslationsPanel();
    const titleInput = within(panel).getAllByRole("textbox")[0] as HTMLInputElement;
    expect(titleInput.value).toBe("শিল্পকৌশল ও ঐতিহ্য");

    fireEvent.change(titleInput, { target: { value: "নতুন শিরোনাম" } });
    fireEvent.click(within(panel).getByText(/Save Translations/));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith("/api/admin/translations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "videoBanner",
          id: "store-config-default",
          language: "bn",
          values: { craftsmanshipTitle: "নতুন শিরোনাম" },
        }),
      });
    });
    await waitFor(() => {
      expect(showToast).toHaveBeenCalledWith(
        expect.stringContaining("Video banner translations saved"),
        "success"
      );
    });
  });
});
