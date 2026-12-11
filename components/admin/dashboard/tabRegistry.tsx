// components/admin/dashboard/tabRegistry.tsx
//
// Registry of lazily-loaded dashboard tabs and modals. Components are split
// with ssr:false — every panel is authenticated admin UI and relies on
// client-only browser APIs (file inputs, localStorage-backed store).

import dynamic from "next/dynamic";

// Shared placeholder shown while a lazily-loaded tab chunk is fetched.
const TabSkeleton = () => (
  <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-8 space-y-4 animate-pulse">
    <div className="h-6 w-1/4 bg-[var(--border)]/60 rounded-lg" />
    <div className="h-4 w-1/2 bg-[var(--border)]/40 rounded-lg" />
    <div className="h-48 w-full bg-[var(--border)]/30 rounded-2xl mt-4" />
  </div>
);

export const OverviewTab = dynamic(() => import("@/components/admin/OverviewTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const ProductsTab = dynamic(() => import("@/components/admin/ProductsTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const OrdersTab = dynamic(() => import("@/components/admin/OrdersTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const WalletsTab = dynamic(() => import("@/components/admin/WalletsTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const SizeChartsTab = dynamic(() => import("@/components/admin/SizeChartsTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const ShippingTab = dynamic(() => import("@/components/admin/ShippingTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const CouponsTab = dynamic(() => import("@/components/admin/CouponsTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const InquiriesTab = dynamic(() => import("@/components/admin/InquiriesTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const BlogTab = dynamic(() => import("@/components/admin/BlogTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const SettingsTab = dynamic(() => import("@/components/admin/SettingsTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const HeroSliderTab = dynamic(() => import("@/components/admin/HeroSliderTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const TranslationsTab = dynamic(() => import("@/components/admin/TranslationsTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const UgcTab = dynamic(() => import("@/components/admin/UgcTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const LookbookTab = dynamic(() => import("@/components/admin/LookbookTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const TestimonialsTab = dynamic(() => import("@/components/admin/TestimonialsTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const FaqTab = dynamic(() => import("@/components/admin/FaqTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const PressLogosTab = dynamic(() => import("@/components/admin/PressLogosTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const GatewaysTab = dynamic(() => import("@/components/admin/GatewaysTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const StatsConfigTab = dynamic(() => import("@/components/admin/StatsConfigTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const NavConfigTab = dynamic(() => import("@/components/admin/NavConfigTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const NewsletterConfigTab = dynamic(() => import("@/components/admin/NewsletterConfigTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const CraftsmanshipTab = dynamic(() => import("@/components/admin/CraftsmanshipTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const LayoutBuilderTab = dynamic(() => import("@/components/admin/LayoutBuilderTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const TrustBadgesTab = dynamic(() => import("@/components/admin/TrustBadgesTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const FooterConfigTab = dynamic(() => import("@/components/admin/FooterConfigTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const PagesTab = dynamic(() => import("@/components/admin/PagesTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const UiStringsTab = dynamic(() => import("@/components/admin/UiStringsTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const OutletsTab = dynamic(() => import("@/components/admin/OutletsTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const ReviewsTab = dynamic(() => import("@/components/admin/ReviewsTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const QATab = dynamic(() => import("@/components/admin/QATab"), { ssr: false, loading: () => <TabSkeleton /> });
export const WaitlistTab = dynamic(() => import("@/components/admin/WaitlistTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const AnalyticsConfigTab = dynamic(() => import("@/components/admin/AnalyticsConfigTab"), { ssr: false, loading: () => <TabSkeleton /> });
export const ProductFormModal = dynamic(() => import("@/components/admin/ProductFormModal"), { ssr: false });
export const PatronDetailModal = dynamic(() => import("@/components/admin/PatronDetailModal"), { ssr: false });
export const InquiryDetailModal = dynamic(() => import("@/components/admin/InquiryDetailModal"), { ssr: false });
export const BlogEditorModal = dynamic(() => import("@/components/admin/BlogEditorModal"), { ssr: false });
export const OrderInvoiceModal = dynamic(() => import("@/components/admin/OrderInvoiceModal"), { ssr: false });
