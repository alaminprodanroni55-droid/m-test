// __tests__/components/ProductCard.test.tsx
// This test suite covers the ProductCard component. It ensures that product
// information (title, price, category) renders correctly, that the currency
// symbol is displayed as per store settings, and that the discount badge
// percentage is computed accurately when an old price is provided.

import "react";
import { render, screen } from "@testing-library/react";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/types/ecommerce";

// Mock the cart and products context providers so that the component can be
// tested in isolation without depending on actual global state.
jest.mock("@/context/CartContext", () => ({
  useCart: () => ({
    addToCart: jest.fn(),
    toggleWishlist: jest.fn(),
    isInWishlist: jest.fn().mockReturnValue(false),
    openQuickView: jest.fn(),
  }),
}));

jest.mock("@/context/ProductsContext", () => ({
  useProducts: () => ({
    storeSettings: { currencySymbol: "$" },
  }),
}));

jest.mock("@/context/LanguageContext", () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

// Sample product data used across multiple test cases.
const mockProduct: Product = {
  id: 101,
  title: "Acoustic Studio Headphones",
  category: "Acoustics",
  price: 199,
  oldPrice: 249,
  rating: 4.8,
  reviewsCount: 12,
  image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500",
  variants: [{ color: "Carbon Black", image: "https://example.com/black.jpg" }],
};

describe("ProductCard Component", () => {
  // Verifies that the component displays the product name, price with correct
  // currency symbol, and category label.
  test("renders product details correctly with dynamic currency", () => {
    render(<ProductCard product={mockProduct} />);

    expect(screen.getByText("Acoustic Studio Headphones")).toBeInTheDocument();
    expect(screen.getByText("$199")).toBeInTheDocument();
    expect(screen.getByText("Acoustics")).toBeInTheDocument();
  });

  // Checks that the discount badge appears when oldPrice exists and shows the
  // correct percentage rounded down.
  test("calculates and displays percentage discount badge if oldPrice is present", () => {
    render(<ProductCard product={mockProduct} />);

    // (249 - 199) / 249 ≈ 20.08% → displayed as "−20%"
    expect(screen.getByText("−20%")).toBeInTheDocument();
  });
});
