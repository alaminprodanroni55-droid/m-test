// Verifies the Stats Counter tab's label translations surface: inputs are
// driven by the buyer's enabled storefront languages (bn/ar + custom), are
// direction-aware, pre-fill stored overrides, and update the localized label
// object without losing the English base or other locales.

import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import StatsConfigTab from "@/components/admin/StatsConfigTab";
import type { AdminStatItem } from "@/types/admin";

jest.mock("@/context/ProductsContext", () => ({
  useOptionalStoreSettings: () => ({
    languageConfig: {
      customLanguages: [
        { code: "fr", label: "French", flag: "🇫🇷", dir: "ltr" },
        { code: "he", label: "Hebrew", flag: "🇮🇱", dir: "rtl" },
      ],
    },
  }),
}));

const BASE_STATS: AdminStatItem[] = [
  {
    id: "stat-1",
    value: 50000,
    baseValue: 50000,
    hybrid: true,
    label: { en: "VIP Patrons", bn: "ভিআইপি প্যাট্রন" },
    suffix: "+",
  },
];

function setup(stats: AdminStatItem[] = BASE_STATS) {
  const setAdminStats = jest.fn();
  render(
    <StatsConfigTab
      adminStats={stats}
      handleSaveStats={() => {}}
      isSavingStats={false}
      isStatsDirty={false}
      setAdminStats={setAdminStats}
    />
  );
  return { setAdminStats };
}

function labelValue(setAdminStats: jest.Mock, base: AdminStatItem[]): AdminStatItem["label"] {
  const updater = setAdminStats.mock.calls[0][0] as (prev: AdminStatItem[]) => AdminStatItem[];
  return updater(base)[0].label;
}

describe("StatsConfigTab label translations", () => {
  it("renders an input for every enabled storefront language", () => {
    setup();

    expect(screen.getByText("Label (Bengali (বাংলা))")).toBeInTheDocument();
    expect(screen.getByText("Label (Arabic (العربية))")).toBeInTheDocument();
    expect(screen.getByText("Label (French)")).toBeInTheDocument();
    expect(screen.getByText("Label (Hebrew)")).toBeInTheDocument();
  });

  it("pre-fills stored per-locale overrides", () => {
    setup();
    expect((screen.getByDisplayValue("ভিআইপি প্যাট্রন") as HTMLInputElement).value).toBe(
      "ভিআইপি প্যাট্রন"
    );
  });

  it("uses the configured text direction per language", () => {
    setup();

    const arabicInput = screen
      .getByText("Label (Arabic (العربية))")
      .closest("div")!
      .querySelector("input")!;
    const frenchInput = screen
      .getByText("Label (French)")
      .closest("div")!
      .querySelector("input")!;
    const hebrewInput = screen
      .getByText("Label (Hebrew)")
      .closest("div")!
      .querySelector("input")!;

    expect(arabicInput.getAttribute("dir")).toBe("rtl");
    expect(frenchInput.getAttribute("dir")).toBe("ltr");
    expect(hebrewInput.getAttribute("dir")).toBe("rtl");
  });

  it("adds a custom-language override while keeping the English base and bn", () => {
    const { setAdminStats } = setup();

    fireEvent.change(screen.getByText("Label (French)").closest("div")!.querySelector("input")!, {
      target: { value: "Patrons VIP" },
    });

    expect(labelValue(setAdminStats, BASE_STATS)).toEqual({
      en: "VIP Patrons",
      bn: "ভিআইপি প্যাট্রন",
      fr: "Patrons VIP",
    });
  });

  it("converts a plain-string label to the localized object form on first override", () => {
    const stringLabelStats: AdminStatItem[] = [
      { id: "stat-2", value: 120, label: "Countries Delivered", suffix: "+" },
    ];
    const { setAdminStats } = setup(stringLabelStats);

    fireEvent.change(screen.getByText("Label (Arabic (العربية))").closest("div")!.querySelector("input")!, {
      target: { value: "الدول" },
    });

    expect(labelValue(setAdminStats, stringLabelStats)).toEqual({
      en: "Countries Delivered",
      ar: "الدول",
    });
  });
});
