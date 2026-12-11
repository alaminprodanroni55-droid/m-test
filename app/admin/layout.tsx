// app/admin/layout.tsx
// This component provides the administrative layout for the backend dashboard.
// It includes a responsive sidebar with navigation links organized by functional
// areas (shop management, store configuration, homepage design, content management).
// The layout features a sticky header with theme toggle, mobile menu support, and
// a secure registry session indicator. All navigation links are dynamically
// highlighted based on the current route and query parameters.

"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ShieldCheck, LayoutDashboard, ArrowLeft, Palette, ChevronDown, ShoppingBag, Package, Users, Ruler, Truck, Tag, MessageSquare, BookOpen, Settings, Image as ImageIcon, Camera, Sparkles, HelpCircle, Award, Landmark, BarChart2, Menu as MenuIcon, Mail, Video, Layers, LayoutTemplate, Building2, Star, Bell, LifeBuoy, Languages, FileText, Type } from "lucide-react";
import AdminThemeToggle from "./AdminThemeToggle";
import { useProducts } from "@/context/ProductsContext";
import { AdminSupportModal } from "@/components/admin/AdminSupportModal";

// Sidebar navigation component that renders the main admin menu.
// It receives an optional onNavClick callback to close the mobile menu when a link is clicked.
function AdminSidebarNav({ onNavClick }: { onNavClick?: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab") || "overview";

  const isTabActive = (tabName: string) => pathname === "/admin" && currentTab === tabName;
  const isThemeActive = pathname === "/admin/theme-options";

  const navClass = (isActive: boolean) =>
    `flex items-center gap-3 px-3 py-2 rounded-lg text-xs uppercase tracking-wider font-semibold transition-all ${
      isActive
        ? "bg-[var(--gold)]/15 text-[var(--gold)] border border-[var(--gold)]/30 font-bold shadow-sm"
        : "text-[var(--text)]/75 hover:text-[var(--gold)] hover:bg-[var(--gold)]/5"
    }`;

  return (
    <nav className="flex flex-col gap-5 text-left font-sans" aria-label="Administrative navigation">
      {/* Core shop management section */}
      <div>
        <span className="text-[8px] tracking-[0.25em] text-[var(--gold)] uppercase font-extrabold mb-2 block">
          Core Shop
        </span>
        <div className="flex flex-col gap-1">
          <Link href="/admin?tab=overview" onClick={onNavClick} className={navClass(isTabActive("overview"))}>
            <LayoutDashboard size={14} /> Overview
          </Link>
          <Link href="/admin?tab=products" onClick={onNavClick} className={navClass(isTabActive("products"))}>
            <Package size={14} /> Master Products
          </Link>
          <Link href="/admin?tab=orders" onClick={onNavClick} className={navClass(isTabActive("orders"))}>
            <ShoppingBag size={14} /> Direct Orders
          </Link>
          <Link href="/admin?tab=wallets" onClick={onNavClick} className={navClass(isTabActive("wallets"))}>
            <Users size={14} /> VIP Patrons
          </Link>
        </div>
      </div>

      {/* Store configuration and payment settings */}
      <div>
        <span className="text-[8px] tracking-[0.25em] text-[var(--gold)] uppercase font-extrabold mb-2 block">
          Store Config &amp; Pay
        </span>
        <div className="flex flex-col gap-1">
          <Link href="/admin?tab=footer_config" onClick={onNavClick} className={navClass(isTabActive("footer_config"))}>
            <LayoutTemplate size={14} /> Footer Manager
          </Link>
          <Link href="/admin?tab=outlets" onClick={onNavClick} className={navClass(isTabActive("outlets"))}>
            <Building2 size={14} /> Flagship Outlets
          </Link>
          <Link href="/admin?tab=settings" onClick={onNavClick} className={navClass(isTabActive("settings"))}>
            <Settings size={14} /> General Settings
          </Link>
          <Link href="/admin?tab=analytics_config" onClick={onNavClick} className={navClass(isTabActive("analytics_config"))}>
            <BarChart2 size={14} /> Analytics &amp; Tracking
          </Link>
          <Link href="/admin?tab=trust_badges" onClick={onNavClick} className={navClass(isTabActive("trust_badges"))}>
            <ShieldCheck size={14} /> Trust Badges
          </Link>
          <Link href="/admin?tab=gateways" onClick={onNavClick} className={navClass(isTabActive("gateways"))}>
            <Landmark size={14} /> Banking &amp; MFS Gateways
          </Link>
          <Link href="/admin?tab=shipping" onClick={onNavClick} className={navClass(isTabActive("shipping"))}>
            <Truck size={14} /> Shipping &amp; Tax
          </Link>
          <Link href="/admin?tab=coupons" onClick={onNavClick} className={navClass(isTabActive("coupons"))}>
            <Tag size={14} /> Promo Coupons
          </Link>
          <Link href="/admin?tab=sizecharts" onClick={onNavClick} className={navClass(isTabActive("sizecharts"))}>
            <Ruler size={14} /> Sizing Directory
          </Link>
          <Link href="/admin/theme-options" onClick={onNavClick} className={navClass(isThemeActive)}>
            <Palette size={14} /> Theme Options
          </Link>
        </div>
      </div>

      {/* Homepage customization and layout */}
      <div>
        <span className="text-[8px] tracking-[0.25em] text-[var(--gold)] uppercase font-extrabold mb-2 block">
          Homepage &amp; Layout
        </span>
        <div className="flex flex-col gap-1">
          <Link href="/admin?tab=layout_builder" onClick={onNavClick} className={navClass(isTabActive("layout_builder"))}>
            <Layers size={14} /> Section Re-order
          </Link>
          <Link href="/admin?tab=nav_config" onClick={onNavClick} className={navClass(isTabActive("nav_config"))}>
            <MenuIcon size={14} /> Menu &amp; Header Nav
          </Link>
          <Link href="/admin?tab=stats_config" onClick={onNavClick} className={navClass(isTabActive("stats_config"))}>
            <BarChart2 size={14} /> Stats Counter
          </Link>
          <Link href="/admin?tab=newsletter_config" onClick={onNavClick} className={navClass(isTabActive("newsletter_config"))}>
            <Mail size={14} /> VIP Newsletter
          </Link>
          <Link href="/admin?tab=craftsmanship" onClick={onNavClick} className={navClass(isTabActive("craftsmanship"))}>
            <Video size={14} /> Video Banner
          </Link>
          <Link href="/admin?tab=heroslider" onClick={onNavClick} className={navClass(isTabActive("heroslider"))}>
            <ImageIcon size={14} /> Hero Banners
          </Link>
          <Link href="/admin?tab=presslogos" onClick={onNavClick} className={navClass(isTabActive("presslogos"))}>
            <Award size={14} /> Press Partner Logos
          </Link>
        </div>
      </div>

      {/* Content management and media */}
      <div>
        <span className="text-[8px] tracking-[0.25em] text-[var(--gold)] uppercase font-extrabold mb-2 block">
          CMS &amp; Media
        </span>
        <div className="flex flex-col gap-1">
          <Link href="/admin?tab=waitlist" onClick={onNavClick} className={navClass(isTabActive("waitlist"))}>
            <Bell size={14} /> Priority Waitlist
          </Link>
          <Link href="/admin?tab=pages" onClick={onNavClick} className={navClass(isTabActive("pages"))}>
            <FileText size={14} /> Page Manager
          </Link>
          <Link href="/admin?tab=reviews" onClick={onNavClick} className={navClass(isTabActive("reviews"))}>
            <Star size={14} /> Reviews &amp; Ratings
          </Link>
          <Link href="/admin?tab=qa" onClick={onNavClick} className={navClass(isTabActive("qa"))}>
            <HelpCircle size={14} /> Q&amp;A Directory
          </Link>
          <Link href="/admin?tab=blog" onClick={onNavClick} className={navClass(isTabActive("blog"))}>
            <BookOpen size={14} /> Maison Journal
          </Link>
          <Link href="/admin?tab=translations" onClick={onNavClick} className={navClass(isTabActive("translations"))}>
            <Languages size={14} /> Content Translations
          </Link>
          <Link href="/admin?tab=ui_strings" onClick={onNavClick} className={navClass(isTabActive("ui_strings"))}>
            <Type size={14} /> UI Strings
          </Link>
          <Link href="/admin?tab=inquiries" onClick={onNavClick} className={navClass(isTabActive("inquiries"))}>
            <MessageSquare size={14} /> Customer Messages
          </Link>
          <Link href="/admin?tab=lookbook" onClick={onNavClick} className={navClass(isTabActive("lookbook"))}>
            <Sparkles size={14} /> Maison Lookbook
          </Link>
          <Link href="/admin?tab=ugc" onClick={onNavClick} className={navClass(isTabActive("ugc"))}>
            <Camera size={14} /> Instagram UGC
          </Link>
          <Link href="/admin?tab=testimonials" onClick={onNavClick} className={navClass(isTabActive("testimonials"))}>
            <Award size={14} /> Client Stories
          </Link>
          <Link href="/admin?tab=faq" onClick={onNavClick} className={navClass(isTabActive("faq"))}>
            <HelpCircle size={14} /> FAQ Directory
          </Link>
        </div>
      </div>
    </nav>
  );
}

// Main layout component that wraps the admin dashboard pages.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const { storeSettings } = useProducts();
  const brandName = storeSettings?.storeName || "ATELIER";

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] font-sans flex flex-col md:flex-row antialiased">
      {/* Sidebar - desktop view */}
      <aside className="hidden md:flex w-64 bg-[var(--card-bg)] border-r border-[var(--border)] flex-col justify-between p-6 shrink-0 h-screen sticky top-0 overflow-y-auto no-scrollbar">
        <div className="flex flex-col gap-6">
          {/* Brand header with store name and registry portal label */}
          <div className="flex flex-col gap-1 text-left">
            <span className="text-[8px] tracking-[0.4em] text-[var(--gold)] uppercase font-bold">
              Registry Portal
            </span>
            <Link href="/" className="font-serif text-base md:text-lg tracking-[0.2em] uppercase font-bold hover:opacity-80 transition-opacity text-[var(--text)] truncate">
              {brandName}
            </Link>
          </div>

          {/* Navigation links with suspense fallback */}
          <Suspense fallback={<div className="h-32 animate-pulse bg-[var(--bg)]/50 rounded-lg" />}>
            <AdminSidebarNav />
          </Suspense>
        </div>

        {/* Sidebar footer: store link, developer support and security indicator */}
        <div className="flex flex-col gap-2.5 pt-5 border-t border-[var(--border)] mt-6 text-left">
          {/* Developer Support interactive trigger button */}
          <button
            type="button"
            onClick={() => setIsSupportModalOpen(true)}
            className="w-full inline-flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--gold)]/10 hover:bg-[var(--gold)] text-[var(--gold)] hover:text-black border border-[var(--gold)]/30 text-[9px] uppercase tracking-wider font-bold transition-all shadow-xs group cursor-pointer active:scale-95"
          >
            <span className="flex items-center gap-1.5">
              <LifeBuoy size={13} className="text-[var(--gold)] group-hover:text-black transition-colors" />
              <span>Developer Support</span>
            </span>
            <span className="text-[8px] bg-green-500/20 text-green-600 px-1.5 py-0.2 rounded font-mono font-bold group-hover:bg-black group-hover:text-[var(--gold)]">
              LIVE
            </span>
          </button>

          <Link
            href="/"
            className="inline-flex items-center gap-2 text-[10px] uppercase tracking-wider text-[var(--muted)] hover:text-[var(--gold)] transition-colors pl-1"
          >
            <ArrowLeft size={12} /> Return to Store
          </Link>

          <div className="flex items-center gap-2 text-[10px] text-[var(--muted)] pl-1">
            <ShieldCheck size={14} className="text-[var(--gold)]" />
            <span>Secure Registry Session</span>
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <main className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Sticky header with mobile menu toggle, theme switch, and status indicator */}
        <header className="h-16 border-b border-[var(--border)] bg-[var(--card-bg)]/80 backdrop-blur-md px-3 sm:px-6 md:px-10 flex items-center justify-between sticky top-0 z-30 select-none">
          {/* Left container: Mobile drawer toggle and desk heading */}
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-1.5 sm:p-2 rounded-lg hover:bg-[var(--bg)] transition-colors cursor-pointer text-[var(--text)] shrink-0"
              aria-label="Toggle mobile menu"
            >
              <ChevronDown size={18} className={`transition-transform duration-300 ${mobileMenuOpen ? "rotate-180 text-[var(--gold)]" : ""}`} />
            </button>
            <h2 className="font-serif text-[11px] sm:text-xs md:text-sm tracking-wider sm:tracking-widest uppercase text-[var(--text)] font-semibold whitespace-nowrap">
              Concierge Desk
            </h2>
          </div>

          {/* Right container: Support, store link, theme toggle, and status indicator */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Developer Support trigger button */}
            <button
              type="button"
              onClick={() => setIsSupportModalOpen(true)}
              className="hidden sm:inline-flex h-8 px-2.5 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[var(--gold)] hover:bg-[var(--gold)]/10 text-[9px] uppercase tracking-wider font-bold rounded-lg items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95"
              title="Need assistance or customization? Contact the author"
            >
              <LifeBuoy size={12} />
              <span>Support</span>
            </button>

            {/* Return to store link - Icon-only button on mobile, with text label on larger screens */}
            <Link
              href="/"
              className="h-8 w-8 sm:w-auto sm:px-2.5 border border-[var(--border)] hover:border-[var(--gold)] text-[var(--text)] hover:text-[var(--gold)] text-[9px] uppercase tracking-wider rounded-lg flex items-center justify-center gap-1.5 transition-colors bg-[var(--card-bg)] shrink-0"
              title="Return to Store"
            >
              <ArrowLeft size={13} />
              <span className="hidden sm:inline">Store</span>
            </Link>

            {/* Dark and light theme toggle button */}
            <div className="shrink-0">
              <AdminThemeToggle />
            </div>

            {/* Live connection badge - Dot only on mobile, full label on desktop */}
            <div 
              className="flex items-center gap-1.5 pl-1 sm:pl-2 shrink-0"
              title="System Online"
            >
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse shrink-0" />
              <span className="hidden sm:inline text-[9px] md:text-[10px] tracking-widest text-[var(--muted)] font-bold uppercase">
                Online
              </span>
            </div>
          </div>
        </header>

        {/* Mobile menu drawer: slides down from the header */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[var(--card-bg)] border-b border-[var(--border)] p-5 flex flex-col gap-2 animate-fadein max-h-[75vh] overflow-y-auto">
            <Suspense fallback={null}>
              <AdminSidebarNav onNavClick={() => setMobileMenuOpen(false)} />
            </Suspense>
          </div>
        )}

        {/* Page content */}
        <div className="flex-1 p-4 md:p-10">{children}</div>
      </main>

      {/* Developer Support Modal */}
      <AdminSupportModal
        isOpen={isSupportModalOpen}
        onClose={() => setIsSupportModalOpen(false)}
        brandName={brandName}
      />
    </div>
  );
}
