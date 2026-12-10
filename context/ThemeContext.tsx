// context/ThemeContext.tsx
// Manages the global theme settings for the application, including colors,
// fonts, layout styles, and UI component variants. It supports persistence
// via localStorage, synchronization with the database via API, and strict
// validation for imported configurations.

"use client";

import type {
  ReactNode} from "react";
import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import type { ThemeSettings} from "@/types/theme";
import { DEFAULT_THEME } from "@/types/theme";
import { useTheme } from "next-themes";

interface ThemeContextType {
  settings: ThemeSettings;
  updateSetting: <K extends keyof ThemeSettings>(key: K, value: ThemeSettings[K]) => void;
  resetToDefaults: () => void;
  exportSettings: () => string;
  importSettings: (json: string) => boolean;
  isDirty: boolean;
  saveSettings: () => Promise<void>;
}

interface ThemeProviderProps {
  children: ReactNode;
  initialTheme?: ThemeSettings | null;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
const STORAGE_KEY = "maison_theme_settings";

// Maps button style values to their corresponding CSS border-radius values.
const BUTTON_RADIUS_MAP = {
  rounded: "0.5rem",
  square: "0px",
  pill: "9999px",
};

// Validates that a color string is non-empty and within a reasonable length.
const isValidColorString = (color: unknown): boolean => {
  return typeof color === "string" && color.trim().length >= 3 && color.trim().length <= 32;
};

export function ThemeProvider({ children, initialTheme }: ThemeProviderProps) {
  // Initialize theme settings from server props, localStorage, or defaults.
  const [settings, setSettings] = useState<ThemeSettings>(() => {
    if (initialTheme) {
      return { ...DEFAULT_THEME, ...initialTheme };
    }
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          return { ...DEFAULT_THEME, ...JSON.parse(stored) };
        } catch (_) {}
      }
    }
    return DEFAULT_THEME;
  });

  const [isDirty, setIsDirty] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const { setTheme } = useTheme();

  // Applies the theme settings to the document root as CSS custom properties and classes.
  const applyTheme = useCallback(
    (theme: ThemeSettings) => {
      if (typeof document === "undefined") return;
      const root = document.documentElement;

      // Set CSS variables with !important to prevent flashing during paint.
      root.style.setProperty("--primary-color", theme.primaryColor, "important");
      root.style.setProperty("--gold", theme.primaryColor, "important");
      root.style.setProperty("--secondary-color", theme.secondaryColor);
      root.style.setProperty("--accent-color", theme.accentColor);
      root.style.setProperty("--font-family", theme.fontFamily);
      root.style.setProperty(
        "--button-radius",
        BUTTON_RADIUS_MAP[theme.buttonStyle] || "0.5rem"
      );

      // Sync dark mode state with next-themes.
      if (!theme.enableDarkMode) {
        setTheme("light");
      }

      // Apply layout class.
      root.classList.remove("layout-full-width", "layout-boxed");
      root.classList.add(`layout-${theme.layout}`);

      // Apply header style class.
      root.classList.remove(
        "header-style-default",
        "header-style-overlay",
        "header-style-sticky"
      );
      root.classList.add(`header-style-${theme.headerStyle}`);

      // Apply card style class.
      root.classList.remove(
        "card-style-shadow",
        "card-style-border",
        "card-style-elevated"
      );
      root.classList.add(`card-style-${theme.cardStyle}`);
    },
    [setTheme]
  );

  // Loads theme from server (database) or falls back to localStorage.
  useEffect(() => {
    if (initialTheme) {
      const merged = { ...DEFAULT_THEME, ...initialTheme };
      setSettings(merged);
      applyTheme(merged);
      setIsLoaded(true);
      return;
    }

    const fetchDBTheme = async () => {
      try {
        const res = await fetch("/api/admin/theme-settings");
        if (res.ok) {
          const dbTheme = await res.json();
          const merged = { ...DEFAULT_THEME, ...dbTheme };
          setSettings(merged);
          applyTheme(merged);
        }
      } catch (_) {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          try {
            const merged = { ...DEFAULT_THEME, ...JSON.parse(stored) };
            setSettings(merged);
            applyTheme(merged);
          } catch (_) {}
        }
      } finally {
        setIsLoaded(true);
      }
    };

    void fetchDBTheme();
  }, [initialTheme, applyTheme]);

  // Persists settings to localStorage and applies them whenever they change.
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      applyTheme(settings);
    }
  }, [settings, isLoaded, applyTheme]);

  const updateSetting = useCallback(
    <K extends keyof ThemeSettings>(key: K, value: ThemeSettings[K]) => {
      setSettings((prev) => {
        const newSettings = { ...prev, [key]: value };
        if (JSON.stringify(prev) !== JSON.stringify(newSettings)) {
          setIsDirty(true);
        }
        return newSettings;
      });
    },
    []
  );

  const resetToDefaults = useCallback(() => {
    setSettings(DEFAULT_THEME);
    setIsDirty(true);
  }, []);

  const exportSettings = useCallback((): string => {
    return JSON.stringify(settings, null, 2);
  }, [settings]);

  // Imports and validates a theme configuration from a JSON string.
  // Returns false if validation fails, otherwise updates the state.
  const importSettings = useCallback((json: string): boolean => {
    try {
      if (!json || typeof json !== "string") return false;
      const parsed = JSON.parse(json.trim());

      // Reject if the parsed value is not a plain object.
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return false;
      }

      // Validate and sanitize each property, falling back to defaults for invalid values.
      const validatedTheme: ThemeSettings = {
        primaryColor: isValidColorString(parsed.primaryColor)
          ? parsed.primaryColor.trim()
          : DEFAULT_THEME.primaryColor,
        secondaryColor: isValidColorString(parsed.secondaryColor)
          ? parsed.secondaryColor.trim()
          : DEFAULT_THEME.secondaryColor,
        accentColor: isValidColorString(parsed.accentColor)
          ? parsed.accentColor.trim()
          : DEFAULT_THEME.accentColor,
        fontFamily:
          typeof parsed.fontFamily === "string" && parsed.fontFamily.trim()
            ? parsed.fontFamily
            : DEFAULT_THEME.fontFamily,
        layout: ["full-width", "boxed"].includes(parsed.layout)
          ? parsed.layout
          : DEFAULT_THEME.layout,
        headerStyle: ["default", "overlay", "sticky"].includes(parsed.headerStyle)
          ? parsed.headerStyle
          : DEFAULT_THEME.headerStyle,
        buttonStyle: ["rounded", "square", "pill"].includes(parsed.buttonStyle)
          ? parsed.buttonStyle
          : DEFAULT_THEME.buttonStyle,
        cardStyle: ["shadow", "border", "elevated"].includes(parsed.cardStyle)
          ? parsed.cardStyle
          : DEFAULT_THEME.cardStyle,
        enableDarkMode:
          typeof parsed.enableDarkMode === "boolean"
            ? parsed.enableDarkMode
            : DEFAULT_THEME.enableDarkMode,
        enableBackToTop:
          typeof parsed.enableBackToTop === "boolean"
            ? parsed.enableBackToTop
            : DEFAULT_THEME.enableBackToTop,
        enableStickyHeader:
          typeof parsed.enableStickyHeader === "boolean"
            ? parsed.enableStickyHeader
            : DEFAULT_THEME.enableStickyHeader,
      };

      setSettings(validatedTheme);
      setIsDirty(true);
      return true;
    } catch (_) {
      return false;
    }
  }, []);

  // Persists the current theme settings to the database via API.
  const saveSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/theme-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });

      if (res.ok) {
        setIsDirty(false);
      }
    } catch (err) {
      console.error("Failed to save theme settings to DB:", err);
    }
  }, [settings]);

  const themeValue = useMemo(
    () => ({
      settings,
      updateSetting,
      resetToDefaults,
      exportSettings,
      importSettings,
      isDirty,
      saveSettings,
    }),
    [settings, updateSetting, resetToDefaults, exportSettings, importSettings, isDirty, saveSettings]
  );

  return (
    <ThemeContext.Provider value={themeValue}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeSettings() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useThemeSettings must be used within a ThemeProvider");
  }
  return context;
}
