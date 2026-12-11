// components/admin/dashboard/dashboardTypes.ts
//
// Shared contract types for the admin dashboard shell and its panels.

import type { AdminOrder, PatronWallet } from "@/types/admin";

export interface DashboardProps {
  initialOrders: AdminOrder[];
  initialPatrons: PatronWallet[];
}

export type TabType =
  | "overview" | "products" | "orders" | "wallets" | "sizecharts"
  | "shipping" | "coupons" | "inquiries" | "blog" | "settings"
  | "heroslider" | "ugc" | "lookbook" | "testimonials" | "faq" | "presslogos"
  | "gateways" | "stats_config" | "nav_config" | "newsletter_config"
  | "craftsmanship" | "layout_builder" | "trust_badges" | "footer_config"
  | "outlets" | "reviews" | "qa" | "analytics_config" | "waitlist" | "translations"
  | "pages" | "ui_strings";
