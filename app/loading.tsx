// app/loading.tsx
// This component serves as the global loading fallback for the application.
// It displays a skeleton placeholder while the page content is being streamed
// from the server, improving perceived performance and user experience
// during navigation. The skeleton mimics the layout of the product grid
// with animated placeholders.

import { ProductGridSkeleton } from "@/components/SkeletonLoaders";

export default function GlobalLoading() {
  return (
    <div className="min-h-screen bg-[var(--bg)] pt-28 pb-16 px-6 md:px-12 lg:px-20 max-w-7xl mx-auto font-sans">
      {/* Header placeholder with pulse animation */}
      <div className="text-center mb-10 animate-pulse">
        <div className="h-3 w-32 bg-[var(--border)] mx-auto rounded mb-3" />
        <div className="h-8 w-64 bg-[var(--border)] mx-auto rounded" />
      </div>
      {/* Skeleton grid for product cards */}
      <ProductGridSkeleton count={8} />
    </div>
  );
}
