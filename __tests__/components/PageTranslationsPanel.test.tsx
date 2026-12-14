// __tests__/components/PageTranslationsPanel.test.tsx
// Verifies the Page Manager translations panel: drafts seed from stored
// overrides, saving PUTs only the edited languages with the page model and
// sanitized values, section-array fields serialize as an index-aligned
// [{ title, body }] array, and a no-edit save is a no-op.

jest.mock("@/context/ProductsContext", () => ({
  useOptionalStoreSettings: jest.fn(),
}));

jest.mock("@/context/FeedbackContext", () => ({
  useFeedback: () => ({ showToast: jest.fn(), showConfirm: jest.fn() }),
}));

import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import { useOptionalStoreSettings } from "@/context/ProductsContext";
import PageTranslationsPanel from "@/components/admin/PageTranslationsPanel";

const useOptionalStoreSettingsMock = useOptionalStoreSettings as jest.Mock;

const baseSettings = {
  translations: JSON.stringify({
    bn: { faqKicker: "সাধারণ প্রশ্ন" },
  }),
};

describe("PageTranslationsPanel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
  });

  it("renders nothing while closed", () => {
    useOptionalStoreSettingsMock.mockReturnValue(baseSettings);
    render(
      <PageTranslationsPanel open={false} onClose={() => {}} model="faqPage" baseTexts={{ faqKicker: "K" }} />
    );
    expect(screen.queryByText("Page Content Translations")).toBeNull();
  });

  it("seeds drafts from stored overrides and shows base text as placeholder", () => {
    useOptionalStoreSettingsMock.mockReturnValue(baseSettings);
    render(
      <PageTranslationsPanel
        open
        onClose={() => {}}
        model="faqPage"
        baseTexts={{ faqKicker: "Care & Support", faqTitle: "FAQ" }}
      />
    );

    const kicker = screen.getByDisplayValue("সাধারণ প্রশ্ন") as HTMLInputElement;
    expect(kicker).toBeTruthy();
    const title = screen.getByPlaceholderText("FAQ") as HTMLInputElement;
    expect(title.value).toBe("");
  });

  it("PUTs only the edited language with the page model and values", async () => {
    useOptionalStoreSettingsMock.mockReturnValue(baseSettings);
    render(
      <PageTranslationsPanel
        open
        onClose={() => {}}
        model="faqPage"
        baseTexts={{ faqKicker: "Care & Support", faqTitle: "FAQ" }}
      />
    );

    fireEvent.change(screen.getByPlaceholderText("FAQ"), { target: { value: "প্রশ্নোত্তর" } });
    fireEvent.click(screen.getByText("Save Translations"));

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
    expect(global.fetch).toHaveBeenCalledWith("/api/admin/translations", expect.objectContaining({ method: "PUT" }));
    const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
    expect(body).toEqual({
      model: "faqPage",
      id: "store-config-default",
      language: "bn",
      values: { faqKicker: "সাধারণ প্রশ্ন", faqTitle: "প্রশ্নোত্তর" },
    });
  });

  it("PUTs once per edited language", async () => {
    useOptionalStoreSettingsMock.mockReturnValue(baseSettings);
    render(
      <PageTranslationsPanel
        open
        onClose={() => {}}
        model="contactPage"
        baseTexts={{ contactKicker: "K", contactTitle: "T", contactAtelierHeading: "A", contactHoursValue: "H", contactFormTitle: "F" }}
      />
    );

    fireEvent.click(screen.getByText("Arabic (العربية)"));
    fireEvent.change(screen.getByPlaceholderText("T"), { target: { value: "أسئلة" } });
    fireEvent.click(screen.getByText("Bengali (বাংলা)"));
    fireEvent.change(screen.getByPlaceholderText("T"), { target: { value: "যোগাযোগ" } });
    fireEvent.click(screen.getByText("Save Translations"));

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));
    const bodies = (global.fetch as jest.Mock).mock.calls.map((c) => JSON.parse(c[1].body));
    expect(bodies.map((b) => b.language).sort()).toEqual(["ar", "bn"]);
  });

  it("serializes section-array fields as an index-aligned [{ title, body }] array", async () => {
    useOptionalStoreSettingsMock.mockReturnValue({ translations: "{}" });
    render(
      <PageTranslationsPanel
        open
        onClose={() => {}}
        model="privacyPage"
        baseTexts={{ privacyKicker: "K", privacyTitle: "T" }}
        baseSections={[
          { title: "Data We Collect", body: "We collect..." },
          { title: "Cookies", body: "We use cookies..." },
        ]}
      />
    );

    const titles = screen.getAllByPlaceholderText("Data We Collect");
    expect(titles).toHaveLength(1);
    fireEvent.change(titles[0], { target: { value: "আমরা যা সংগ্রহ করি" } });
    const bodies = screen.getAllByPlaceholderText("We collect...");
    fireEvent.change(bodies[0], { target: { value: "আমরা সংগ্রহ করি..." } });

    fireEvent.click(screen.getByText("Save Translations"));
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
    const sections = JSON.parse(body.values.privacySectionsConfig);
    expect(sections).toEqual([
      { title: "আমরা যা সংগ্রহ করি", body: "আমরা সংগ্রহ করি..." },
      { title: "", body: "" },
    ]);
    expect(body.values.privacyKicker).toBeUndefined();
  });

  it("does not call the API when nothing was edited", async () => {
    useOptionalStoreSettingsMock.mockReturnValue(baseSettings);
    render(
      <PageTranslationsPanel open onClose={() => {}} model="faqPage" baseTexts={{ faqKicker: "K", faqTitle: "T" }} />
    );

    fireEvent.click(screen.getByText("Save Translations"));
    await act(async () => {});

    expect(global.fetch).not.toHaveBeenCalled();
  });
});
