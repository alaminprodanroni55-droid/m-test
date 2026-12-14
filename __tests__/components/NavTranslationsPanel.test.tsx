// Verifies the Header & Mobile Navigation inline translations panel: language
// tabs, per-label editing that keeps routes/order shared with the base config,
// and the edited-language badge.

import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import NavTranslationsPanel from "@/components/admin/NavTranslationsPanel";
import type { NavTranslationsController } from "@/components/admin/NavTranslationsPanel";
import type { NavLinkItem } from "@/lib/header-nav";

jest.mock("@/context/ProductsContext", () => ({
  useOptionalStoreSettings: () => ({
    languageConfig: {
      customLanguages: [{ code: "fr", label: "French", flag: "🇫🇷", dir: "ltr" }],
    },
  }),
}));

const BASE_LINKS: NavLinkItem[] = [
  {
    id: "nav-1",
    label: "Our Story",
    href: "/about",
    openInNewTab: false,
    children: [
      { id: "sub-1", label: "Heritage", href: "/about#heritage", openInNewTab: false },
    ],
  },
  { id: "nav-2", label: "Journal", href: "/blog", openInNewTab: false },
];

const buildController = (): { controller: NavTranslationsController; onNavChange: jest.Mock } => {
  const onNavChange = jest.fn();
  const controller: NavTranslationsController = {
    activeLang: "bn",
    drafts: {},
    edited: {},
    onLangChange: jest.fn(),
    onNavChange,
  };
  return { controller, onNavChange };
};

describe("NavTranslationsPanel", () => {
  it("renders nothing when closed", () => {
    const { container } = render(
      <NavTranslationsPanel open={false} controller={buildController().controller} baseLinks={BASE_LINKS} onClose={() => {}} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("lists built-in languages plus enabled custom languages", () => {
    render(
      <NavTranslationsPanel open controller={buildController().controller} baseLinks={BASE_LINKS} onClose={() => {}} />
    );
    expect(screen.getByText(/Bengali/)).toBeInTheDocument();
    expect(screen.getByText(/Arabic/)).toBeInTheDocument();
    expect(screen.getByText(/French/)).toBeInTheDocument();
  });

  it("marks the active language tab as selected", () => {
    render(
      <NavTranslationsPanel open controller={buildController().controller} baseLinks={BASE_LINKS} onClose={() => {}} />
    );
    const activeTab = screen.getByText(/Bengali/).closest("button");
    expect(activeTab?.className).toContain("bg-[var(--gold)]");
  });

  it("edits a top-level menu label while keeping href and order shared", () => {
    const { controller, onNavChange } = buildController();
    render(
      <NavTranslationsPanel open controller={controller} baseLinks={BASE_LINKS} onClose={() => {}} />
    );

    const inputs = screen.getAllByRole("textbox");
    expect(inputs).toHaveLength(3);

    fireEvent.change(inputs[0], { target: { value: "আমাদের গল্প" } });

    expect(onNavChange).toHaveBeenCalledTimes(1);
    const payload = JSON.parse(onNavChange.mock.calls[0][1] as string);
    expect(payload).toHaveLength(2);
    expect(payload[0].label).toBe("আমাদের গল্প");
    expect(payload[0].href).toBe("/about");
    expect(payload[0].children[0].label).toBe("Heritage");
    expect(payload[1].label).toBe("Journal");
  });

  it("edits a sub-menu label without touching the parent label", () => {
    const { controller, onNavChange } = buildController();
    render(
      <NavTranslationsPanel open controller={controller} baseLinks={BASE_LINKS} onClose={() => {}} />
    );

    fireEvent.change(screen.getAllByRole("textbox")[1], { target: { value: "ঐতিহ্য" } });

    const payload = JSON.parse(onNavChange.mock.calls[0][1] as string);
    expect(payload[0].label).toBe("Our Story");
    expect(payload[0].children[0].label).toBe("ঐতিহ্য");
    expect(payload[0].children[0].href).toBe("/about#heritage");
  });

  it("uses the stored draft value instead of the base when one exists", () => {
    const { controller } = buildController();
    controller.drafts.bn = {
      headerNavConfig: JSON.stringify([
        { id: "nav-1", label: "সংগ্রহ", href: "/shop", openInNewTab: false },
      ]),
    };
    render(
      <NavTranslationsPanel open controller={controller} baseLinks={BASE_LINKS} onClose={() => {}} />
    );

    const firstInput = screen.getAllByRole("textbox")[0] as HTMLInputElement;
    expect(firstInput.value).toBe("সংগ্রহ");
  });

  it("shows an edit badge for languages with pending edits", () => {
    const { controller } = buildController();
    controller.edited.bn = true;
    render(
      <NavTranslationsPanel open controller={controller} baseLinks={BASE_LINKS} onClose={() => {}} />
    );
    expect(screen.getByText("edit")).toBeInTheDocument();
  });
});
