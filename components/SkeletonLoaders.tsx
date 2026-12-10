// components/SkeletonLoaders.tsx
// Provides reusable skeleton loading placeholders for various UI components
// including product cards, grids, blog posts, table rows, and empty states.
// These improve perceived performance while content is being fetched.

import React from "react";
import { PackageOpen } from "lucide-react";

// Renders a placeholder for a single product card during loading.
export function ProductCardSkeleton() {
  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl p-4 flex flex-col gap-4 animate-pulse select-none">
      <div className="aspect-[3/4] w-full bg-[var(--bg)] rounded-xl" />
      <div className="space-y-2">
        <div className="h-3 w-1/3 bg-[var(--border)] rounded" />
        <div className="h-4 w-3/4 bg-[var(--border)] rounded" />
        <div className="h-4 w-1/4 bg-[var(--border)] rounded" />
      </div>
    </div>
  );
}

// Renders a grid of product card skeletons, suitable for shop and collection pages.
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 w-full">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

// Renders a grid of blog post skeletons for article listings.
export function BlogGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 w-full">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl p-5 space-y-4 animate-pulse">
          <div className="aspect-[16/10] w-full bg-[var(--bg)] rounded-xl" />
          <div className="h-3 w-1/4 bg-[var(--border)] rounded" />
          <div className="h-5 w-5/6 bg-[var(--border)] rounded" />
          <div className="h-10 w-full bg-[var(--bg)] rounded" />
        </div>
      ))}
    </div>
  );
}

// Renders skeleton rows for tables, such as admin panels or user order histories.
export function TableRowSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="w-full space-y-3 p-4 animate-pulse">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4 items-center justify-between border-b border-[var(--border)]/40 pb-3">
          {Array.from({ length: cols }).map((_, c) => (
            <div key={c} className="h-4 bg-[var(--bg)] rounded flex-1 mx-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

// Props for the EmptyState component, allowing customization of title, description, icon, and optional action.
interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  actionText?: string;
  onAction?: () => void;
}

// A reusable empty state UI component displayed when no data is available.
export function EmptyState({
  title = "No Records Found",
  description = "There are no matching items available in this directory.",
  icon = <PackageOpen size={36} className="text-[var(--gold)] opacity-60 animate-bounce" />,
  actionText,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 md:p-12 text-center bg-[var(--card-bg)]/40 border border-[var(--border)]/60 rounded-3xl animate-fadein my-4 font-sans select-none">
      <div className="mb-3">{icon}</div>
      <h4 className="font-serif text-base font-semibold text-[var(--text)] uppercase tracking-wider">{title}</h4>
      <p className="text-xs text-[var(--muted)] max-w-sm mt-1.5 leading-relaxed font-light">{description}</p>
      {actionText && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 px-6 py-2.5 bg-[var(--gold)] text-black text-[10px] font-bold uppercase tracking-widest rounded-lg hover:bg-black hover:text-[var(--gold)] transition-colors cursor-pointer"
        >
          {actionText}
        </button>
      )}
    </div>
  );
}
