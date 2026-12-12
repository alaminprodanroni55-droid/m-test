// __tests__/unit/shopClient.test.tsx
// Regression tests for the shop page's filter/pagination URL-sync logic:
// the initial price range must span the full catalog when no price params
// exist (Number(null) is 0, which used to collapse it to [min, min]),
// pagination clicks must survive the filter-sync effect, malformed URL
// params must never corrupt state, and deep links must not be rewritten.

import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

let currentParams = new URLSearchParams();
let paramsObj: { get: (k: string) => string | null } = { get: () => null };
let fetchMock: jest.Mock;
const replaceSpy = jest.fn();

function setParams(query: string) {
  currentParams = new URLSearchParams(query);
  paramsObj = { get: (k: string) => currentParams.get(k) };
}

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceSpy, push: jest.fn() }),
  useSearchParams: () => paramsObj,
}));
jest.mock("next/image", () => {
  const MockImage = (props: Record<string, unknown>) => <img alt="" {...(props as object)} />;
  MockImage.displayName = "MockImage";
  return MockImage;
});
jest.mock("next/link", () => {
  const MockLink = ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  );
  MockLink.displayName = "MockLink";
  return MockLink;
});
jest.mock("@/context/CartContext", () => ({
  useCart: () => ({ addToCart: jest.fn(), toggleWishlist: jest.fn(), isInWishlist: () => false }),
}));
jest.mock("@/context/ProductsContext", () => ({
  useProducts: () => ({ products: [], storeSettings: { currencySymbol: "$" } }),
}));
jest.mock("@/context/LanguageContext", () => ({
  useTranslation: () => ({ t: (_k: string, fb?: string) => fb || _k }),
}));
jest.mock("@/components/ProductCard", () => ({
  ProductCard: ({ product }: { product: { id: string } }) => <div data-testid="card">{product.id}</div>,
}));
jest.mock("@/components/SkeletonLoaders", () => ({ ProductGridSkeleton: () => <div /> }));

import ShopClient from "@/app/shop/ShopClient";

const mkProducts = (n: number, page = 1) =>
  Array.from({ length: n }, (_, i) => ({
    id: (page - 1) * n + i + 1,
    title: `Product ${(page - 1) * n + i + 1}`,
    price: 100,
    image: "/x.jpg",
    category: "Cravats",
    rating: 4,
    reviewsCount: 5,
    details: "d",
    variants: [],
    sizes: [],
  }));

const paginated = (page: number) => ({
  products: mkProducts(12, page),
  pagination: { totalItems: 100, totalPages: 9, currentPage: page, limit: 12, hasMore: page < 9 },
});

function mockFetch() {
  fetchMock = jest.fn().mockImplementation((url: string) => {
    const page = Number(new URL(url, "http://localhost").searchParams.get("page") || 1);
    return Promise.resolve({ ok: true, json: () => Promise.resolve(paginated(page)) });
  });
  global.fetch = fetchMock as unknown as typeof fetch;
}

function renderShop() {
  return render(
    <ShopClient
      initialData={paginated(1)}
      initialCategories={["Cravats"]}
      initialCategoryCounts={{ Cravats: 100 }}
      absoluteMin={50}
      absoluteMax={1000}
    />
  );
}

describe("ShopClient filter and pagination sync", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setParams("");
    window.scrollTo = jest.fn();
    mockFetch();
  });

  it("starts with the full price range when no price params exist", async () => {
    renderShop();
    await waitFor(() => expect(screen.getAllByTestId("card").length).toBe(12));

    fireEvent.click(screen.getByRole("checkbox"));

    await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(0));
    const lastUrl = String(fetchMock.mock.calls.slice(-1)[0][0]);
    expect(lastUrl).toContain("categories=Cravats");
    expect(lastUrl).not.toContain("maxPrice");
    expect(lastUrl).not.toContain("minPrice");
  });

  it("keeps page 2 when the user clicks page 2", async () => {
    renderShop();
    await waitFor(() => expect(screen.getAllByTestId("card").length).toBe(12));

    fireEvent.click(screen.getByRole("button", { name: "2" }));

    await waitFor(() => {
      const calls = fetchMock.mock.calls;
      expect(calls.length).toBeGreaterThan(0);
      const lastUrl = String(calls[calls.length - 1][0]);
      expect(lastUrl).toContain("page=2");
    });
    expect(replaceSpy).toHaveBeenCalledWith(
      expect.stringContaining("page=2"),
      expect.objectContaining({ scroll: false })
    );
  });

  it("sanitizes malformed URL params during external navigation", async () => {
    setParams("sort=garbage&rating=99&minPrice=abc");
    renderShop();
    await waitFor(() => expect(screen.getAllByTestId("card").length).toBe(12));

    fireEvent.click(screen.getByRole("checkbox"));

    await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(0));
    const lastUrl = String(fetchMock.mock.calls.slice(-1)[0][0]);
    expect(lastUrl).toContain("sortBy=featured");
    expect(lastUrl).not.toContain("minRating");
    expect(lastUrl).not.toContain("minPrice");
    expect(lastUrl).not.toContain("maxPrice");
  });

  it("does not rewrite a deep-linked page position after mount", async () => {
    setParams("category=Cravats&page=3");
    renderShop();
    await waitFor(() => expect(screen.getAllByTestId("card").length).toBe(12));

    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(replaceSpy).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
