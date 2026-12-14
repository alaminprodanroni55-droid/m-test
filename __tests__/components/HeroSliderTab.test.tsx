// __tests__/components/HeroSliderTab.test.tsx
// Covers the Hero Banners admin tab: the banner registry list, reorder
// buttons, the per-banner inline translations panel (language tabs, seeded
// drafts, heroSlide PUT payloads), and the empty state.

import React from "react";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import HeroSliderTab from "@/components/admin/HeroSliderTab";
import type { AdminHeroSlide } from "@/types/admin";

const showToast = jest.fn();

jest.mock("@/context/FeedbackContext", () => ({
  useFeedback: () => ({ showToast }),
}));

jest.mock("@/context/ProductsContext", () => {
  const settings = {
    languageConfig: {
      customLanguages: [{ code: "fr", label: "French", flag: "🇫🇷", dir: "ltr" }],
    },
  };
  return { useOptionalStoreSettings: () => settings };
});

const SLIDES: AdminHeroSlide[] = [
  {
    id: "slide-1",
    type: "image",
    mediaUrl: "https://cdn.example.com/one.jpg",
    subtitle: "New Season",
    title: "Autumn Atelier",
    ctaText: "Explore Collection",
    ctaLink: "/shop",
    order: 0,
  },
  {
    id: "slide-2",
    type: "video",
    mediaUrl: "https://cdn.example.com/two.mp4",
    subtitle: "Heritage",
    title: "Winter Craft",
    ctaText: "Discover",
    ctaLink: "/about",
    order: 1,
  },
];

const buildProps = () => ({
  editingSlide: null,
  handleCreateHeroSlide: jest.fn((e: React.FormEvent) => e.preventDefault()),
  handleDeleteHeroSlide: jest.fn(),
  handleEditHeroSlideClick: jest.fn(),
  handleMoveHeroSlide: jest.fn(),
  handleMediaUpload: jest.fn(),
  heroSlides: SLIDES,
  isLoadingHero: false,
  isUploadingMedia: false,
  newSlideCtaLink: "/shop",
  newSlideCtaText: "Explore Collection",
  newSlideMediaUrl: "",
  newSlideSubtitle: "",
  newSlideTitle: "",
  newSlideType: "image" as const,
  setNewSlideCtaLink: jest.fn(),
  setNewSlideCtaText: jest.fn(),
  setNewSlideMediaUrl: jest.fn(),
  setNewSlideSubtitle: jest.fn(),
  setNewSlideTitle: jest.fn(),
  setNewSlideType: jest.fn(),
});

beforeEach(() => {
  jest.clearAllMocks();
  global.fetch = jest.fn().mockResolvedValue({ ok: true });
});

describe("HeroSliderTab", () => {
  it("renders the banner registry with media details", () => {
    render(<HeroSliderTab {...buildProps()} />);

    expect(screen.getByText(/Autumn Atelier/)).toBeInTheDocument();
    expect(screen.getByText(/Winter Craft/)).toBeInTheDocument();
    expect(screen.getByText("CTA: \"Explore Collection\" ➔ /shop")).toBeInTheDocument();
  });

  it("exposes reorder buttons with boundary disabled states", () => {
    const props = buildProps();
    render(<HeroSliderTab {...props} />);

    const moveUpButtons = screen.getAllByTitle(/Move banner up/);
    expect(moveUpButtons[0]).toBeDisabled();
    expect(moveUpButtons[1]).not.toBeDisabled();

    fireEvent.click(screen.getAllByTitle(/Move banner down/)[0]);
    expect(props.handleMoveHeroSlide).toHaveBeenCalledWith(0, "down");
  });

  it("opens the per-banner translations panel with language tabs", () => {
    render(<HeroSliderTab {...buildProps()} />);

    expect(screen.queryByText(/Banner Translations/)).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByText(/Translate/)[0]);

    expect(screen.getByText(/Banner Translations — Autumn Atelier/)).toBeInTheDocument();
    expect(screen.getByText(/Bengali/)).toBeInTheDocument();
    expect(screen.getByText(/Arabic/)).toBeInTheDocument();
    expect(screen.getByText(/French/)).toBeInTheDocument();
  });

  it("seeds drafts from stored slide overrides and saves with the heroSlide payload", async () => {
    const slides: AdminHeroSlide[] = [
      {
        ...SLIDES[0],
        translations: { bn: { title: "শরৎ আতেলিয়ে" } },
      } as AdminHeroSlide,
      SLIDES[1],
    ];
    render(<HeroSliderTab {...buildProps()} heroSlides={slides} />);

    fireEvent.click(screen.getAllByText(/Translate/)[0]);
    const panel = screen.getByText(/Banner Translations/).closest(
      "div[class*='space-y-4 relative']"
    ) as HTMLElement;

    const titleInput = within(panel).getAllByRole("textbox")[0] as HTMLInputElement;
    expect(titleInput.value).toBe("শরৎ আতেলিয়ে");

    fireEvent.change(titleInput, { target: { value: "নতুন শিরোনাম" } });
    fireEvent.click(within(panel).getByText(/Save Translations/));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith("/api/admin/translations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "heroSlide",
          id: "slide-1",
          language: "bn",
          values: { title: "নতুন শিরোনাম" },
        }),
      });
    });
    await waitFor(() => {
      expect(showToast).toHaveBeenCalledWith(
        expect.stringContaining("Hero banner translations saved"),
        "success"
      );
    });
  });

  it("shows the empty state when no banners exist", () => {
    render(<HeroSliderTab {...buildProps()} heroSlides={[]} />);

    expect(screen.getByText(/No hero slides yet/)).toBeInTheDocument();
  });
});
