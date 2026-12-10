// app/shop/loading.tsx
// This component displays a skeleton loading state while the shop page content is streaming.
// It mimics the layout of the shop page with placeholder elements for the header, sidebar,
// and product grid to improve perceived performance during navigation.

import { ProductGridSkeleton } from "@/components/SkeletonLoaders";

export default function ShopLoading() {
  return (
    <div className="min-h-screen bg-[var(--bg)] pt-24 pb-16 px-6 md:px-12 lg:px-20 max-w-7xl mx-auto font-sans">
      <div className="text-center mb-10 animate-pulse">
        <div className="h-3 w-28 bg-[var(--border)] mx-auto rounded mb-3" />
        <div className="h-8 w-56 bg-[var(--border)] mx-auto rounded" />
      </div>
      <div className="flex gap-8 items-start">
        <div className="hidden lg:block w-64 h-96 bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl animate-pulse shrink-0" />
        <div className="flex-1">
          <ProductGridSkeleton count={6} />
        </div>
      </div>
    </div>
  );
}
