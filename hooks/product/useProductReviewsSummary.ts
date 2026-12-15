"use client";

import { useState, useEffect } from "react";
import type { Dispatch, SetStateAction } from "react";

import type {
  Product,
  ProductReview,
} from "@/types/ecommerce";

export function useProductReviewsSummary({ product, setExpandedTabIndices }: { product: Product | null; setExpandedTabIndices: Dispatch<SetStateAction<Record<number, boolean>>> }) {

  // Scrolls to the reviews accordion. The desktop and mobile layouts each
  // render their own copy, so we pick whichever one is currently visible.
  const handleScrollToReviews = () => {
    // Expand the reviews tab (index 1) so the target is measurable.
    setExpandedTabIndices((prev) => ({ ...prev, 1: true }));
    
    // Wait for the DOM to expand before measuring scroll position.
    setTimeout(() => {
      const reviewNodes = document.querySelectorAll<HTMLElement>("[data-accordion-id='reviews']");
      
      // offsetParent is null when the ancestor chain has display: none —
      // that's how we filter out the hidden responsive copy.
      let targetElement: HTMLElement | null = null;
      for (let i = 0; i < reviewNodes.length; i++) {
        const node = reviewNodes[i];
        if (node.offsetParent !== null || node.getBoundingClientRect().height > 0) {
          targetElement = node;
          break;
        }
      }

      const activeTarget = targetElement || reviewNodes[0];

      if (activeTarget) {
        const headerOffset = 100;
        const elementPosition = activeTarget.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

        window.scrollTo({
          top: offsetPosition,
          behavior: "smooth",
        });
      }
    }, 150);
  };

  // Live Q&A and review counts fetched after mount; the initial values come
  // from the product row so the panel doesn't flash zero.
  const [qaCount, setQaCount] = useState<number>(0);
  const [reviewsCount, setReviewsCount] = useState<number>(product?.reviewsCount || 0);
  // Null means "no real rating exists yet" — the UI then shows an honest
  // no-reviews message instead of a fabricated 5.0-star average.
  const [avgRating, setAvgRating] = useState<number | null>(
    product?.rating && (product?.reviewsCount || 0) > 0 ? product.rating : null
  );

  useEffect(() => {
    if (!product?.id) return;

    fetch(`/api/questions?productId=${product.id}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setQaCount(data.length);
      })
      .catch(() => {});

    fetch(`/api/reviews?productId=${product.id}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setReviewsCount(data.length);
          // Average only real ratings — a missing/zero rating is skipped,
          // never silently counted as a 5.
          const rated = data.filter((r: ProductReview) => Number(r.rating) > 0);
          if (rated.length > 0) {
            const sum = rated.reduce((acc: number, r: ProductReview) => acc + Number(r.rating), 0);
            setAvgRating(Math.round((sum / rated.length) * 10) / 10);
          } else {
            setAvgRating(null);
          }
        }
      })
      .catch(() => {});
  }, [product?.id]);

  return {
    qaCount,
    setQaCount,
    reviewsCount,
    setReviewsCount,
    avgRating,
    setAvgRating,
    handleScrollToReviews,
  };
}

export type ReviewsModel = ReturnType<typeof useProductReviewsSummary>;
