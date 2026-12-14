// components/product/ProductStoreStockModal.tsx
// This client component renders a modal that displays physical store inventory
// for a product. It includes an interactive satellite map (Leaflet, bundled
// locally via the shared useLeaflet hook — no CDN dependency) with GPS
// location detection, store markers, and a list of outlets sorted by distance.
// Users can search for outlets by name or city, and clicking a store in the
// list centers the map on that location and opens its popup marker.

"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { X, MapPin, Search, RefreshCw, Compass, WifiOff } from "lucide-react";
import type { Product, StoreOutlet, OutletStockItem } from "@/types/ecommerce";
import { sortOutletsByDistance } from "@/lib/geo";
import { useTranslation } from "@/context/LanguageContext";
import { localizeText } from "@/lib/i18n-content";
import { useLeaflet, type LeafletMap, type LeafletMarker } from "@/hooks/useLeaflet";

interface ProductStoreStockModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  outlets: StoreOutlet[];
  showToast: (msg: string, type?: "success" | "error" | "info") => void;
}

export function ProductStoreStockModal({
  isOpen,
  onClose,
  product,
  outlets,
  showToast,
}: ProductStoreStockModalProps) {
  const [storeSearch, setStoreSearch] = useState("");
  const { t, language } = useTranslation();

  // Localized outlet fields — translated name/city/address when the active
  // content language has an override, English base otherwise.
  const outletName = useCallback(
    (outlet: StoreOutlet) => localizeText(outlet, language, "name", outlet.name),
    [language]
  );
  const outletCity = useCallback(
    (outlet: StoreOutlet) => localizeText(outlet, language, "city", outlet.city),
    [language]
  );
  const outletAddress = useCallback(
    (outlet: StoreOutlet) => localizeText(outlet, language, "address", outlet.address),
    [language]
  );
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Interactive Map States
  const { L, isReady: isMapReady, error: mapError, retry: retryMap } = useLeaflet(isOpen);
  const mapRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<LeafletMarker[]>([]);

  // Keep the Leaflet canvas in sync with its container so tiles never render
  // grey or misaligned after modal open animations or viewport resizes.
  useEffect(() => {
    const el = mapRef.current;
    if (!isMapReady || !el || typeof ResizeObserver === "undefined") return;

    const ro = new ResizeObserver(() => leafletMapRef.current?.invalidateSize());
    ro.observe(el);
    const settle = setTimeout(() => leafletMapRef.current?.invalidateSize(), 250);

    return () => {
      ro.disconnect();
      clearTimeout(settle);
    };
  }, [isMapReady]);

  // Initialize and update the Leaflet map when ready.
  useEffect(() => {
    if (!isOpen || !isMapReady || !L || !mapRef.current) return;

    const initialLat = userCoords ? userCoords.lat : (outlets[0]?.lat || 40.7635);
    const initialLng = userCoords ? userCoords.lng : (outlets[0]?.lng || -73.9741);

    if (!leafletMapRef.current) {
      const map = L.map(mapRef.current, {
        zoomControl: false,
        attributionControl: false,
      }).setView([initialLat, initialLng], userCoords ? 10 : 3);

      // Use CartoDB dark tile layer for a premium look.
      L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png", {
        maxZoom: 18,
        subdomains: "abcd",
        tileSize: 512,
        zoomOffset: -1,
      }).addTo(map);

      leafletMapRef.current = map;
    }

    const map = leafletMapRef.current;

    // Fly to the user's location if available.
    if (userCoords) {
      map.flyTo([userCoords.lat, userCoords.lng], 10, { duration: 1.5 });
    }

    // Clear existing markers from the map.
    markersRef.current.forEach((m) => map.removeLayer(m));
    markersRef.current = [];

    // Add a pulsing user location marker if GPS coordinates are available.
    if (userCoords) {
      const userIcon = L.divIcon({
        className: "custom-user-pin",
        html: `
          <div style="position: relative; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;">
            <div style="position: absolute; width: 24px; height: 24px; border-radius: 50%; border: 1.5px solid #10B981; background: rgba(16, 185, 129, 0.3); animation: ping 1.5s infinite;"></div>
            <div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;">
              <div style="width: 10px; height: 10px; border-radius: 50%; background: #10B981; border: 2px solid #fff; box-shadow: 0 0 10px #10B981;"></div>
            </div>
          </div>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });
      const userMarker = L.marker([userCoords.lat, userCoords.lng], { icon: userIcon }).addTo(map);
      markersRef.current.push(userMarker);
    }

    // Add outlet markers (gold pins) for each store.
    outlets.forEach((outlet) => {
      const outletIcon = L.divIcon({
        className: "custom-outlet-pin",
        html: `
          <div style="width: 12px; height: 12px; border-radius: 50%; background: var(--gold); border: 2px solid #000; box-shadow: 0 0 8px var(--gold); cursor: pointer;"></div>
        `,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });

      const marker = L.marker([outlet.lat, outlet.lng], { icon: outletIcon }).addTo(map);
      marker.bindPopup(`<strong style="font-family: serif; color: #111;">${outletName(outlet)}</strong><br/><span style="font-size: 10px;">${outletCity(outlet)}</span>`);
      markersRef.current.push(marker);
    });
  }, [isOpen, isMapReady, userCoords, outlets, L, language, outletName, outletCity, outletAddress]);

  // Clean up the map instance when the modal closes.
  useEffect(() => {
    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, [isOpen]);

  // Parse the outlet stock configuration from the product.
  const parsedOutletStock: OutletStockItem[] = (() => {
    if (!product.outletStock) return [];
    if (Array.isArray(product.outletStock)) return product.outletStock;
    try {
      return JSON.parse(product.outletStock as string);
    } catch (_e) {
      return [];
    }
  })();

  // State to track the currently selected outlet for highlighting.
  const [selectedOutletId, setSelectedOutletId] = useState<string | null>(null);

  if (!isOpen) return null;

  // Centers the map on a specific outlet and opens its popup marker.
  const handleOutletClick = (outlet: StoreOutlet) => {
    setSelectedOutletId(outlet.id);

    if (leafletMapRef.current && outlet.lat && outlet.lng) {
      // Fly smoothly to the outlet location with a zoom level of 14.
      leafletMapRef.current.flyTo([outlet.lat, outlet.lng], 14, {
        duration: 1.2,
        easeLinearity: 0.25,
      });

      // Find the corresponding marker and open its popup.
      const targetMarker = markersRef.current.find((m: LeafletMarker) => {
        const pos = m.getLatLng();
        return Math.abs(pos.lat - outlet.lat) < 0.0001 && Math.abs(pos.lng - outlet.lng) < 0.0001;
      });

      if (targetMarker) {
        targetMarker.openPopup();
      }
    }
  };

  // Retrieves the stock count for a given outlet ID from the parsed outlet stock.
  const getOutletStockCount = (outletId: string): number => {
    const item = parsedOutletStock.find((o) => o.outletId === outletId);
    return item ? Number(item.stock || 0) : 0;
  };

  // Requests the user's GPS location using the browser's Geolocation API.
  const handleAutoDetectLocation = () => {
    if (!navigator.geolocation) {
      showToast(t("pdpMod.store.toastUnsupported", "Geolocation is not supported by your browser."), "error");
      return;
    }

    setDetectingLocation(true);
    showToast(t("pdpMod.store.toastAcquiring", "Acquiring GPS coordinates..."), "info");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setUserCoords({ lat: latitude, lng: longitude });
        setDetectingLocation(false);
        showToast(t("pdpMod.store.toastDetected", "GPS location detected! Map & outlets sorted by proximity."), "success");
      },
      () => {
        showToast(t("pdpMod.store.toastDenied", "Location access denied by user."), "error");
        setDetectingLocation(false);
      }
    );
  };

  // Sorts and filters outlets based on the search query and user coordinates.
  const sortedFilteredOutlets = (() => {
    let list = [...outlets];

    if (storeSearch.trim()) {
      const q = storeSearch.toLowerCase().trim();
      list = list.filter(
        (o) =>
          o.name.toLowerCase().includes(q) ||
          o.city.toLowerCase().includes(q) ||
          o.address.toLowerCase().includes(q)
      );
    }

    if (userCoords) {
      return sortOutletsByDistance(userCoords.lat, userCoords.lng, list);
    }

    // If no user coordinates, return the list with placeholder distance values.
    return list.map((o) => ({ ...o, distanceKm: 0, distanceText: "" }));
  })();

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/75 backdrop-blur-md z-[99999] flex items-center justify-center p-4 animate-fadein font-sans select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--card-bg)] border border-[var(--gold)]/40 rounded-3xl p-6 md:p-8 w-full max-w-lg shadow-2xl relative text-left max-h-[90vh] overflow-y-auto no-scrollbar space-y-4"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 text-[var(--muted)] hover:text-white bg-[var(--bg)] border border-[var(--border)] w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors z-30"
          aria-label={t("pdpMod.store.closeAria", "Close modal")}
        >
          <X size={16} />
        </button>

        {/* Header */}
        <div>
          <div className="flex items-center gap-1.5 text-[var(--gold)] font-bold text-[8.5px] uppercase tracking-[0.25em] mb-1">
            <MapPin size={13} />
            <span>{t("pdpMod.store.header", "Boutique Inventory & GPS Map")}</span>
          </div>
          <h3 className="font-serif text-lg font-bold text-[var(--text)]">
            {t("pdpMod.store.title", "Flagship Store Stock & Distance")}
          </h3>
          <p className="text-[10px] text-[var(--muted)] font-light leading-relaxed">
            {t("pdpMod.store.desc", "Check physical stock for “{title}” on map and locate your nearest outlet.").replace("{title}", product.title)}
          </p>
        </div>

        {/* Interactive Satellite Map Container */}
        <div className="relative aspect-[16/9] w-full rounded-2xl border border-[var(--border)] bg-stone-950 overflow-hidden shadow-inner">
          {mapError ? (
            <div className="absolute inset-0 bg-stone-950 z-20 flex flex-col items-center justify-center gap-3 px-6 text-center">
              <WifiOff size={16} className="text-[var(--gold)]" />
              <span className="text-[var(--gold)] font-mono text-[9px] uppercase tracking-widest">
                {t("pdpMod.store.mapError", "Live map could not be loaded. Check your connection and try again.")}
              </span>
              <button
                type="button"
                onClick={retryMap}
                className="flex items-center gap-1.5 rounded-lg border border-[var(--gold)]/40 bg-[var(--gold)]/10 px-3 py-1.5 text-[9px] font-mono font-bold uppercase tracking-widest text-[var(--gold)] transition-colors hover:bg-[var(--gold)] hover:text-black cursor-pointer"
              >
                <RefreshCw size={11} />
                {t("pdpMod.store.mapRetry", "Retry")}
              </button>
            </div>
          ) : !isMapReady && (
            <div className="absolute inset-0 bg-stone-950 flex items-center justify-center gap-2 text-[var(--gold)] text-[9px] font-mono uppercase tracking-widest animate-pulse">
              <RefreshCw size={14} className="animate-spin" />
              <span>{t("pdpMod.store.mapLoading", "Loading Satellite Map...")}</span>
            </div>
          )}
          <div ref={mapRef} className="w-full h-full z-10" />

          <div className="absolute top-2 left-2 z-20 bg-black/80 backdrop-blur-md px-2.5 py-1 rounded-full border border-[var(--gold)]/30 text-[8px] uppercase tracking-widest font-mono font-bold text-[var(--gold)] flex items-center gap-1">
            <Compass size={10} className="animate-spin [animation-duration:10s]" />
            <span>{userCoords ? t("pdpMod.store.gpsActive", "GPS Position Active") : t("pdpMod.store.gpsIdle", "Global Outlets Map")}</span>
          </div>
        </div>

        {/* GPS Detection and Search */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleAutoDetectLocation}
            disabled={detectingLocation}
            className="w-full py-2.5 bg-[var(--gold)] text-black hover:bg-white text-[9px] font-bold uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md active:scale-95 disabled:opacity-50"
          >
            <MapPin size={13} />
            {detectingLocation
              ? t("pdpMod.store.detecting", "Acquiring GPS Coordinates...")
              : t("pdpMod.store.autoDetect", "Auto-Detect My GPS Location")}
          </button>

          <div className="relative">
            <input
              type="text"
              value={storeSearch}
              onChange={(e) => setStoreSearch(e.target.value)}
              placeholder={t("pdpMod.store.searchPlaceholder", "SEARCH CITY OR OUTLET...")}
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 text-xs text-[var(--text)] uppercase tracking-wider focus:outline-none focus:border-[var(--gold)] pr-10"
            />
            <Search size={14} className="absolute right-3.5 top-2.5 text-[var(--muted)]" />
          </div>
        </div>

        {/* Outlets List */}
        <div className="space-y-2.5 pt-1">
          <span className="text-[8px] uppercase tracking-widest font-bold text-[var(--gold)] block border-b border-[var(--border)]/40 pb-1">
            {userCoords
              ? t("pdpMod.store.sortedLabel", "Outlets Sorted by Distance to You")
              : t("pdpMod.store.directoryLabel", "Boutique Outlets Directory")}
          </span>

          <div className="space-y-2 max-h-48 overflow-y-auto no-scrollbar">
            {sortedFilteredOutlets.length > 0 ? (
              sortedFilteredOutlets.map((outlet) => {
                const stockCount = getOutletStockCount(outlet.id);
                const isInstock = stockCount > 0;
                const isSelected = selectedOutletId === outlet.id;

                return (
                  <div
                    key={outlet.id}
                    onClick={() => handleOutletClick(outlet)}
                    className={`p-3 border rounded-xl flex items-start justify-between gap-3 transition-all cursor-pointer select-none active:scale-[0.99] ${
                      isSelected
                        ? "bg-[var(--gold)]/15 border-[var(--gold)] ring-1 ring-[var(--gold)] shadow-md"
                        : isInstock
                        ? "bg-[var(--bg)]/50 border-[var(--border)] hover:border-[var(--gold)]/60 hover:bg-[var(--bg)]"
                        : "bg-red-500/5 border-red-500/10 opacity-70 hover:border-red-500/30"
                    }`}
                    title={t("pdpMod.store.cardTitle", "Click to view and focus location on map")}
                  >
                    <div className="space-y-0.5 min-w-0 text-left">
                      <h5 className={`font-serif text-xs font-bold truncate transition-colors ${
                        isSelected ? "text-[var(--gold)]" : "text-[var(--text)]"
                      }`}>
                        📍 {outletName(outlet)}
                      </h5>
                      <p className="text-[9px] text-[var(--muted)] leading-relaxed font-light truncate">
                        {outletAddress(outlet)}
                      </p>
                      {userCoords && outlet.distanceText && (
                        <span className="text-[8px] font-mono text-green-600 font-bold block pt-0.5">
                          ⚡ {outlet.distanceText}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0 select-none">
                      {isInstock ? (
                        <span className="text-[7.5px] font-extrabold uppercase tracking-wider text-green-600 bg-green-500/10 border border-green-500/20 px-2 py-0.5 rounded-full">
                          {t("pdpMod.store.inStock", "{count} in stock").replace("{count}", String(stockCount))}
                        </span>
                      ) : (
                        <span className="text-[7.5px] font-extrabold uppercase tracking-wider text-red-500 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full">
                          {t("pdpMod.store.outOfStock", "Out of stock")}
                        </span>
                      )}
                      <span className="text-[7.5px] text-[var(--gold)] font-semibold uppercase hover:underline">
                        {t("pdpMod.store.viewOnMap", "View on Map ➔")}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-6 border border-dashed border-[var(--border)] rounded-xl text-xs text-[var(--muted)]">
                {t("pdpMod.store.noOutlets", "No matching outlets found.")}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
