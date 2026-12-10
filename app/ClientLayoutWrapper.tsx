// app/ClientLayoutWrapper.tsx
// This component serves as the root layout wrapper for the client-side application.
// It dynamically loads non-critical interactive components (Analytics, BackToTop,
// CartDrawer, QuickViewModal, PWAInstallPrompt, SWRegister, LivePurchaseToast)
// using Next.js dynamic imports to reduce the initial JavaScript bundle size.
// For admin routes, it renders only the children without the standard store layout.

"use client";

import React from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { BottomNavigation } from "@/components/BottomNavigation";
import { SmoothScroll } from "@/components/SmoothScroll";

// Non-critical components are loaded on demand to minimize initial JavaScript bundle size.
// This improves the Core Web Vitals (LCP, FID) by deferring non-essential scripts.
const AnalyticsScripts = dynamic(
  () => import("@/components/AnalyticsScripts").then((m) => m.AnalyticsScripts),
  { ssr: false }
);

const BackToTop = dynamic(
  () => import("@/components/BackToTop").then((m) => m.BackToTop),
  { ssr: false }
);

const CartDrawer = dynamic(
  () => import("@/components/CartDrawer").then((m) => m.CartDrawer),
  { ssr: false }
);

const QuickViewModal = dynamic(
  () => import("@/components/QuickViewModal").then((m) => m.QuickViewModal),
  { ssr: false }
);

const PWAInstallPrompt = dynamic(
  () => import("@/components/PWAInstallPrompt").then((m) => m.PWAInstallPrompt),
  { ssr: false }
);

const SWRegister = dynamic(
  () => import("@/components/SWRegister").then((m) => m.SWRegister),
  { ssr: false }
);

const LivePurchaseToast = dynamic(
  () => import("@/components/LivePurchaseToast").then((m) => m.LivePurchaseToast),
  { ssr: false }
);

export function ClientLayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  // For admin routes, we skip the store layout and only render the page content.
  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <SmoothScroll>
      <SWRegister />
      <AnalyticsScripts />
      <Header />
      <main id="main-content" tabIndex={-1} className="focus:outline-none min-h-screen">
        {children}
      </main>
      <Footer />
      <CartDrawer />
      <BottomNavigation />
      <BackToTop />
      <QuickViewModal />
      <PWAInstallPrompt />
      <LivePurchaseToast />
    </SmoothScroll>
  );
}
