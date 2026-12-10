// __tests__/components/FooterTrustStrip.test.tsx
// Verifies that the universal trust badge strip renders the translated badge
// labels and descriptions from the store setting's translations override
// while keeping icons and logos untouched.

import "react";
import { render, screen } from "@testing-library/react";
import { FooterTrustStrip } from "@/components/FooterTrustStrip";
import type { TrustBadgeItem } from "@/types/ecommerce";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";
const baseBadges: TrustBadgeItem[] = [
  { id: "secure", iconName: "Lock", label: "Guaranteed Checkout", description: "256-bit SSL encrypted & secure" },
  { id: "shipping", iconName: "Truck", label: "Insured Delivery", description: "Complimentary express shipping" },
];

function makeSettings(withTranslation: boolean) {
  const badges = withTranslation ? [
    { label: "নিশ্চিত চেকআউট", description: "২৫৬-বিট এনক্রিপ্টেড" },
    { label: "বিমাবদ্ধ ডেলিভারি", description: "বিনামূল্যে এক্সপ্রেস শিপিং" },
  ] : undefined;
  return {
    trustBadgesConfig: JSON.stringify(baseBadges),
    translations: withTranslation ? { bn: { trustBadgesConfig: JSON.stringify(badges) } } : undefined,
  };
}

jest.mock("@/context/ProductsContext", () => ({
  useProducts: jest.fn(),
}));

jest.mock("@/context/LanguageContext", () => ({
  useTranslation: jest.fn(),
}));

jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: Record<string, unknown>) => <img {...props} alt={String(props.alt ?? "")} />,
}));

describe("FooterTrustStrip translations", () => {
  it("renders Bengali badge labels and descriptions from the store translations override", async () => {
    (useProducts as unknown as jest.Mock).mockReturnValue({ storeSettings: makeSettings(true) });
    (useTranslation as unknown as jest.Mock).mockReturnValue({ t: (_k: string, f?: string) => f || _k, language: "bn" });

    render(<FooterTrustStrip />);

    expect(screen.getByText("নিশ্চিত চেকআউট")).toBeInTheDocument();
    expect(screen.getByText("২৫৬-বিট এনক্রিপ্টেড")).toBeInTheDocument();
    expect(screen.getByText("বিমাবদ্ধ ডেলিভারি")).toBeInTheDocument();
    expect(screen.getByText("বিনামূল্যে এক্সপ্রেস শিপিং")).toBeInTheDocument();
    expect(screen.queryByText("Guaranteed Checkout")).not.toBeInTheDocument();
  });

  it("falls back to the base English labels in Bengali when no override exists", () => {
    (useProducts as unknown as jest.Mock).mockReturnValue({ storeSettings: makeSettings(false) });
    (useTranslation as unknown as jest.Mock).mockReturnValue({ t: (_k: string, f?: string) => f || _k, language: "bn" });

    render(<FooterTrustStrip />);

    expect(screen.getByText("Guaranteed Checkout")).toBeInTheDocument();
    expect(screen.getByText("Insured Delivery")).toBeInTheDocument();
  });
});
