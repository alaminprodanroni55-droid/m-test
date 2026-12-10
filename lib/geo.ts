// lib/geo.ts
// Provides geographic utility functions for calculating distances between
// coordinates using the Haversine formula. Includes formatting and sorting
// of store outlets by proximity to the user's location.

import type { StoreOutlet } from "@/types/ecommerce";

/**
 * Calculates the exact distance between two GPS coordinates in Kilometers
 * using the Haversine formula.
 *
 * @param lat1 - Latitude of the first point
 * @param lon1 - Longitude of the first point
 * @param lat2 - Latitude of the second point
 * @param lon2 - Longitude of the second point
 * @returns Distance in kilometers rounded to 1 decimal place
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return Math.round(distance * 10) / 10; // Keep one decimal place.
}

/**
 * Formats a distance in kilometers into a human-readable string.
 * Displays meters if less than 1 km.
 */
export function formatDistanceText(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)} meters away`;
  }
  return `${km} km away`;
}

/**
 * Sorts an array of store outlets by proximity to the user's current location.
 * Each outlet is augmented with distanceKm and distanceText fields.
 *
 * @param userLat - User's latitude
 * @param userLng - User's longitude
 * @param outlets - List of store outlets with lat/lng properties
 * @returns Sorted array of outlets with distance metadata
 */
export function sortOutletsByDistance(
  userLat: number,
  userLng: number,
  outlets: StoreOutlet[]
): (StoreOutlet & { distanceKm: number; distanceText: string })[] {
  return outlets
    .map((outlet) => {
      const dist = calculateDistanceKm(userLat, userLng, outlet.lat, outlet.lng);
      return {
        ...outlet,
        distanceKm: dist,
        distanceText: formatDistanceText(dist),
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);
}
