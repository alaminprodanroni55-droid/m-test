// __tests__/components/ThemeDarkModeSync.test.tsx
// Reproduces the dark-mode toggle behavior: the Theme Options enableDarkMode
// setting must drive the next-themes class on <html>, and the personal
// header toggle must not be permanently clobbered by the store-wide setting.

import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { ThemeProvider as NextThemeProvider, useTheme } from "next-themes";
import { ThemeProvider, useThemeSettings } from "@/context/ThemeContext";
import { DEFAULT_THEME } from "@/types/theme";

let nextThemesState = { setTheme: (_t: string) => {}, resolvedTheme: "light" as string };

function Probe() {
  const th = useTheme();
  nextThemesState = { setTheme: th.setTheme, resolvedTheme: th.resolvedTheme ?? "light" };
  return null;
}

function Harness({ initialTheme }: { initialTheme: typeof DEFAULT_THEME | null }) {
  const { settings, updateSetting } = useThemeSettings();
  return (
    <div>
      <Probe />
      <span data-testid="dark">{String(settings.enableDarkMode)}</span>
      <button data-testid="toggle" onClick={() => updateSetting("enableDarkMode", !settings.enableDarkMode)}>
        toggle
      </button>
      <button data-testid="touch" onClick={() => updateSetting("accentColor", "#123456")}>
        touch
      </button>
    </div>
  );
}

function renderHarness(initialTheme: typeof DEFAULT_THEME | null) {
  return render(
    <NextThemeProvider attribute="class" defaultTheme="system" enableSystem storageKey="maison_theme_mode">
      <ThemeProvider initialTheme={initialTheme}>
        <Harness initialTheme={initialTheme} />
      </ThemeProvider>
    </NextThemeProvider>
  );
}

describe("dark mode sync between ThemeContext and next-themes", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("applies the dark class when enableDarkMode is on and removes it when off", async () => {
    renderHarness({ ...DEFAULT_THEME, enableDarkMode: true });
    await act(async () => {});

    expect(screen.getByTestId("dark").textContent).toBe("true");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    fireEvent.click(screen.getByTestId("toggle"));
    await act(async () => {});

    expect(screen.getByTestId("dark").textContent).toBe("false");
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    fireEvent.click(screen.getByTestId("toggle"));
    await act(async () => {});
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("re-applies the store-wide setting when any other setting changes", async () => {
    renderHarness({ ...DEFAULT_THEME, enableDarkMode: true });
    await act(async () => {});
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    fireEvent.click(screen.getByTestId("touch"));
    await act(async () => {});

    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("personal header toggle survives unrelated settings changes", async () => {
    renderHarness({ ...DEFAULT_THEME, enableDarkMode: false });
    await act(async () => {});
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    act(() => {
      nextThemesState.setTheme("dark");
    });
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    fireEvent.click(screen.getByTestId("touch"));
    await act(async () => {});

    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("respects the saved personal preference on load even when the store-wide dark setting is on", async () => {
    window.localStorage.setItem("maison_theme_mode", "light");

    renderHarness({ ...DEFAULT_THEME, enableDarkMode: true });
    await act(async () => {});

    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("still applies the store-wide setting on load when the visitor has no saved preference", async () => {
    renderHarness({ ...DEFAULT_THEME, enableDarkMode: true });
    await act(async () => {});

    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("in-session admin edits still drive the theme after a stored preference was respected on load", async () => {
    window.localStorage.setItem("maison_theme_mode", "light");

    renderHarness({ ...DEFAULT_THEME, enableDarkMode: true });
    await act(async () => {});
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    fireEvent.click(screen.getByTestId("toggle"));
    await act(async () => {});

    expect(screen.getByTestId("dark").textContent).toBe("false");
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    fireEvent.click(screen.getByTestId("toggle"));
    await act(async () => {});
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });
});
