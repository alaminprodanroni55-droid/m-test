// types/theme.ts
export type LayoutOption = "full-width" | "boxed";
export type HeaderStyle = "default" | "overlay" | "sticky";
export type ButtonStyle = "rounded" | "square" | "pill";
export type CardStyle = "shadow" | "border" | "elevated";

export interface ThemeSettings {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  fontFamily: string;
  layout: LayoutOption;
  headerStyle: HeaderStyle;
  buttonStyle: ButtonStyle;
  cardStyle: CardStyle;
  enableDarkMode: boolean;
  enableBackToTop: boolean;
  enableStickyHeader: boolean;
}

export const DEFAULT_THEME: ThemeSettings = {
  primaryColor: "#C5A880",
  secondaryColor: "#1F2937",
  accentColor: "#111111",
  fontFamily: "Inter, sans-serif",
  layout: "full-width",
  headerStyle: "default",
  buttonStyle: "rounded",
  cardStyle: "shadow",
  enableDarkMode: true,
  enableBackToTop: true,
  enableStickyHeader: true,
};
