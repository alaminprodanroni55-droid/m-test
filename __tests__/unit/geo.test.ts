// __tests__/unit/geo.test.ts
// Verifies the Haversine distance calculation, distance formatting and the
// proximity sorting of store outlets.

import { calculateDistanceKm, formatDistanceText, sortOutletsByDistance } from "@/lib/geo";
import type { StoreOutlet } from "@/types/ecommerce";

describe("calculateDistanceKm", () => {
  it("returns 0 for identical coordinates", () => {
    expect(calculateDistanceKm(23.8, 90.4, 23.8, 90.4)).toBe(0);
  });

  it("measures a known Dhaka → Chittagong distance within tolerance", () => {
    const km = calculateDistanceKm(23.81, 90.41, 22.36, 91.84);
    expect(km).toBeGreaterThan(200);
    expect(km).toBeLessThan(240);
  });

  it("keeps sub-kilometer distances accurate to one decimal place", () => {
    expect(calculateDistanceKm(23.8, 90.4, 23.8005, 90.4)).toBeCloseTo(0.06, 1);
  });
});

describe("formatDistanceText", () => {
  it("shows meters below one kilometer", () => {
    expect(formatDistanceText(0.4)).toBe("400 meters away");
  });

  it("shows kilometers from one kilometer up", () => {
    expect(formatDistanceText(12)).toBe("12 km away");
  });
});

describe("sortOutletsByDistance", () => {
  const outlets: StoreOutlet[] = [
    { id: "1", name: "Dhanmondi", city: "Dhaka", address: "Rd 27", lat: 23.75, lng: 90.37, enabled: true },
    { id: "2", name: "Gulshan", city: "Dhaka", address: "Ave 45", lat: 23.79, lng: 90.41, enabled: true },
  ];

  it("augments each outlet with distance metadata and sorts nearest first", () => {
    const sorted = sortOutletsByDistance(23.79, 90.41, outlets);
    expect(sorted[0].name).toBe("Gulshan");
    expect(sorted[1].name).toBe("Dhanmondi");
    expect(sorted.every((o) => typeof o.distanceKm === "number")).toBe(true);
    expect(sorted.every((o) => o.distanceText.length > 0)).toBe(true);
  });
});
