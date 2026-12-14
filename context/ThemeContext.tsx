// context/ThemeContext.tsx
// Manages the global theme settings for the application, including colors,
// fonts, layout styles, and UI component variants. It supports persistence
// via localStorage, synchronization with the database via API, and strict
// validation for imported configurations.

"use client";

import type {
  ReactNode} from "react";
import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from "react";
import type { ThemeSettings} from "@/types/theme";
import { DEFAULT_THEME } from "@/types/theme";
import { sanitizeThemeSettings } from "@/lib/theme-settings";
import { useTheme } from "next-themes";

interface ThemeContextType {
  settings: ThemeSettings;
  updateSetting: <K extends keyof ThemeSettings>(key: K, value: ThemeSettings[K]) => void;
  resetToDefaults: () => void;
  exportSettings: () => string;
  importSettings: (json: string) => boolean;
  isDirty: boolean;
  isSaving: boolean;
  saveSettings: () => Promise<boolean>;
}

interface ThemeProviderProps {
  children: ReactNode;
  initialTheme?: ThemeSettings | null;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
const STORAGE_KEY = "maison_theme_settings";
// Must stay in sync with the storageKey passed to next-themes in app/providers.tsx.
const THEME_MODE_STORAGE_KEY = "maison_theme_mode";

// Maps button style values to their corresponding CSS border-radius values.
const BUTTON_RADIUS_MAP = {
  rounded: "0.5rem",
  square: "0px",
  pill: "9999px",
};

export function ThemeProvider({ children, initialTheme }: ThemeProviderProps) {
  // Initialize theme settings from server props, localStorage, or defaults.
  const [settings, setSettings] = useState<ThemeSettings>(() => {
    if (initialTheme) {
      return sanitizeThemeSettings(initialTheme);
    }
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          return sanitizeThemeSettings(JSON.parse(stored));
        } catch (_) {}
      }
    }
    return DEFAULT_THEME;
  });

  const [isDirty, setIsDirty] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { setTheme } = useTheme();
  const appliedDarkModeRef = useRef<boolean | null>(null);
  const isDirtyRef = useRef(false);

  // Applies the theme settings to the document root as CSS custom properties and classes.
  // When `respectStoredThemeMode` is set (initial-load paths only), the store-wide
  // enableDarkMode acts as a default: it is skipped if the visitor already has a
  // personal theme-mode preference saved by the header toggle, so a refresh never
  // overrides the visitor's choice.
  const applyTheme = useCallback(
    (theme: ThemeSettings, options?: { respectStoredThemeMode?: boolean }) => {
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

      // Sync dark mode state with next-themes only when the store-wide
      // setting actually changes. setTheme's identity churns whenever the
      // next-themes theme state changes, so calling it unconditionally would
      // re-trigger effects and fight the visitor's personal header toggle.
      // On load paths, a saved personal preference wins over the store-wide
      // default — appliedDarkModeRef is still recorded so later in-session
      // admin edits keep previewing correctly.
      if (appliedDarkModeRef.current !== theme.enableDarkMode) {
        appliedDarkModeRef.current = theme.enableDarkMode;
        const hasStoredThemeMode =
          options?.respectStoredThemeMode === true &&
          typeof window !== "undefined" &&
          localStorage.getItem(THEME_MODE_STORAGE_KEY) !== null;
        if (!hasStoredThemeMode) {
          setTheme(theme.enableDarkMode ? "dark" : "light");
        }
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

  // Keeps a stable reference to applyTheme so load effects never re-run
  // because next-themes handed us a new setTheme identity.
  const applyThemeRef = useRef(applyTheme);
  useEffect(() => {
    applyThemeRef.current = applyTheme;
  }, [applyTheme]);

  // Loads theme from server (database) or falls back to localStorage. Runs
  // only on initialTheme changes — never on applyTheme identity churn — and
  // never clobbers unsaved preview edits.
  useEffect(() => {
    if (isDirtyRef.current) {
      setIsLoaded(true);
      return;
    }

    if (initialTheme) {
      const merged = sanitizeThemeSettings(initialTheme);
      setSettings(merged);
      applyThemeRef.current(merged, { respectStoredThemeMode: true });
      setIsLoaded(true);
      return;
    }

    const fetchDBTheme = async () => {
      try {
        const res = await fetch("/api/admin/theme-settings");
        if (res.ok) {
          const dbTheme = await res.json();
          const merged = sanitizeThemeSettings(dbTheme);
          setSettings(merged);
          applyThemeRef.current(merged, { respectStoredThemeMode: true });
        }
      } catch (_) {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          try {
            const merged = sanitizeThemeSettings(JSON.parse(stored));
            setSettings(merged);
            applyThemeRef.current(merged, { respectStoredThemeMode: true });
          } catch (_) {}
        }
      } finally {
        setIsLoaded(true);
      }
    };

    void fetchDBTheme();
  }, [initialTheme]);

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
          isDirtyRef.current = true;
        }
        return newSettings;
      });
    },
    []
  );

  const resetToDefaults = useCallback(() => {
    setSettings(DEFAULT_THEME);
    setIsDirty(true);
    isDirtyRef.current = true;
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

      setSettings(sanitizeThemeSettings(parsed));
      setIsDirty(true);
      isDirtyRef.current = true;
      return true;
    } catch (_) {
      return false;
    }
  }, []);

  // Persists the current theme settings to the database via API. Returns
  // whether the server actually accepted the payload so the caller can
  // surface failures instead of a false success toast.
  const saveSettings = useCallback(async (): Promise<boolean> => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/theme-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });

      if (res.ok) {
        setIsDirty(false);
        isDirtyRef.current = false;
        return true;
      }
      return false;
    } catch (err) {
      console.error("Failed to save theme settings to DB:", err);
      return false;
    } finally {
      setIsSaving(false);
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
      isSaving,
      saveSettings,
    }),
    [settings, updateSetting, resetToDefaults, exportSettings, importSettings, isDirty, isSaving, saveSettings]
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
