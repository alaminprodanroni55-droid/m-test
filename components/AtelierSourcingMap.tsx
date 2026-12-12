// components/AtelierSourcingMap.tsx
// This component renders an interactive heritage GPS sourcing map for a product,
// displaying the geographical lifecycle of materials and craftsmanship. It uses
// Leaflet (bundled locally via the shared useLeaflet hook — no CDN dependency)
// to render a dark satellite map with animated golden polyline routes
// connecting each sourcing stage, along with markers that highlight the active
// stage. The component supports dynamic sourcing configurations from the product
// data and falls back to default stages based on product category.

"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { MapPin, Globe, Compass, Leaf, UserCheck, RefreshCw, Plus, Minus, Route, WifiOff } from "lucide-react";
import type { Product } from "@/types/ecommerce";
import { useProducts } from "@/context/ProductsContext";
import { KineticTitle } from "@/components/KineticTitle";
import { useTranslation } from "@/context/LanguageContext";
import { useLeaflet, type LeafletMap, type LeafletMarker, type LeafletPolyline } from "@/hooks/useLeaflet";

interface AtelierSourcingMapProps {
  product: Product;
}

type SourcingStageInput = LiveSourcingStage & {
  mapX?: number;
  mapY?: number;
};

export interface LiveSourcingStage {
  phase: string;
  location: string;
  coordinates: string;
  artisan: string;
  carbonOffset: string;
  details: string;
  lat: number;
  lng: number;
}

export function AtelierSourcingMap({ product }: AtelierSourcingMapProps) {
  const { storeSettings } = useProducts();
  const { t } = useTranslation();
  const brandName = storeSettings?.storeName || "Maison";

  const [activeStep, setActiveStep] = useState(0);

  const { L, isReady: isMapReady, error: mapError, retry: retryMap } = useLeaflet();

  const mapRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<LeafletMarker[]>([]);
  const polylineRef = useRef<LeafletPolyline | null>(null);

  // Reset to the first stage when the product changes.
  useEffect(() => {
    setActiveStep(0);
  }, [product]);

  // Parse the sourcing configuration from the product data.
  // If a custom config exists, use it; otherwise fall back to category defaults.
  const { isEnabled, stages } = useMemo(() => {
    if (product.sourcingConfig) {
      try {
        const parsed = typeof product.sourcingConfig === "string" 
          ? JSON.parse(product.sourcingConfig) 
          : product.sourcingConfig;

        let enabledStatus = true;
        let stagesList: SourcingStageInput[] = [];

        if (Array.isArray(parsed)) {
          stagesList = parsed;
        } else if (parsed && typeof parsed === "object") {
          enabledStatus = parsed.enabled !== false;
          stagesList = parsed.stages || [];
        }

        if (!enabledStatus) {
          return { isEnabled: false, stages: [] };
        }

        if (stagesList.length > 0) {
          const formatted = stagesList.map((item, idx) => ({
            phase: item.phase || `Phase ${idx + 1}`,
            location: item.location || `${brandName} Atelier`,
            coordinates: item.coordinates || "00.00° N, 00.00° E",
            artisan: item.artisan || "Master Artisan",
            carbonOffset: item.carbonOffset || "Eco Certified",
            details: item.details || "Artisanal sourcing details.",
            lat: typeof item.lat === "number" ? item.lat : (item.mapY ? (50 - item.mapY * 0.4) : 43.76),
            lng: typeof item.lng === "number" ? item.lng : (item.mapX ? (item.mapX * 1.8 - 90) : 11.25),
          }));
          return { isEnabled: true, stages: formatted };
        }
      } catch (e) {
        console.error("Failed to parse sourcingConfig JSON:", e);
      }
    }

    // Default stages based on product category.
    const isSneakers = product.category === "Sneakers";
    const isAcoustics = product.category === "Acoustics";
    const _isTimepieces = product.category === "Timepieces";

    const defaultStages: LiveSourcingStage[] = isSneakers ? [
      {
        phase: "Phase 1: Vulcanized Natural Rubber Sourcing",
        location: "Venice, Veneto, Italy",
        coordinates: "45.44° N, 12.31° E",
        artisan: "Master Alessandro Rossi",
        carbonOffset: "92% Carbon Neutral",
        details: "Natural latex rubber gathered responsibly from sustainably managed forests, cured using eco-conscious thermal methods.",
        lat: 45.44,
        lng: 12.31,
      },
      {
        phase: "Phase 2: Organic Cotton Canvas Weaving",
        location: "High Plateau, Tibet",
        coordinates: "36.61° N, 101.77° E",
        artisan: "Himalayan Weavers Guild",
        carbonOffset: "Zero Pesticide Guarantee",
        details: "Long-staple organic cotton yarn cultivated without synthetic fertilizers, hand-loomed into high-density upper canvas.",
        lat: 36.61,
        lng: 101.77,
      },
      {
        phase: "Phase 3: Hand Finishing & Assembly",
        location: "Naples, Campania, Italy",
        coordinates: "40.85° N, 14.26° E",
        artisan: "Cobbler Sofia Neri",
        carbonOffset: "Zero Waste Assembly",
        details: "Master cobblers execute double-stitched seam reinforcements and hand-finish the vulcanized rubber outsoles.",
        lat: 40.85,
        lng: 14.26,
      },
    ] : isAcoustics ? [
      {
        phase: "Phase 1: Surgical-Grade Alloy Casting",
        location: "Saxony, Germany",
        coordinates: "51.05° N, 13.73° E",
        artisan: "Metallurgist Hans Werner",
        carbonOffset: "100% Recycled Alloys",
        details: "High-conductivity recycled aluminum alloys cast into ergonomic earcup skeletons for resonance control.",
        lat: 51.05,
        lng: 13.73,
      },
      {
        phase: "Phase 2: Leather Conditioning & Stitching",
        location: "Tuscany, Italy",
        coordinates: "43.76° N, 11.25° E",
        artisan: "Tanner Matteo Ricci",
        carbonOffset: "Vegetable-Tanned Hides",
        details: "Supple hides hand-conditioned with botanical mimosa extracts and precision-stitched around acoustic memory foam.",
        lat: 43.76,
        lng: 11.25,
      },
      {
        phase: "Phase 3: Transducer Acoustic Calibration",
        location: "Geneva, Switzerland",
        coordinates: "46.20° N, 6.14° E",
        artisan: "Sound Eng. Pierre Blanc",
        carbonOffset: "Solar Lab Powered",
        details: "Custom dynamic drivers calibrated in anechoic test chambers to guarantee precise acoustic balance and minimal distortion.",
        lat: 46.20,
        lng: 6.14,
      },
    ] : [
      {
        phase: "Phase 1: Raw Organic Cashmere Harvesting",
        location: "Inner Mongolia, Gobi",
        coordinates: "43.80° N, 111.80° E",
        artisan: "Nomadic Herders Guild",
        carbonOffset: "Cruelty-Free Fibers",
        details: "Ultra-soft raw cashmere fibers ethically combed from free-roaming goats during spring molt cycles.",
        lat: 43.80,
        lng: 111.80,
      },
      {
        phase: "Phase 2: Botanical Leather Tanning",
        location: "Tuscany, Italy",
        coordinates: "43.76° N, 11.25° E",
        artisan: "Tanner Matteo Ricci",
        carbonOffset: "Chemical-Free Tanning",
        details: "Full-grain saddle hides cured using natural tree bark tannins for a rich, enduring luster.",
        lat: 43.76,
        lng: 11.25,
      },
      {
        phase: "Phase 3: Master Hand Assembly",
        location: `${brandName} Ateliers, Italy`,
        coordinates: "43.76° N, 11.25° E",
        artisan: "Artisan Beatrice Gallo",
        carbonOffset: "Hand-Crafted Heritage",
        details: "Individual creations assembled, hand-stitched with waxed linen thread, and stamped with authentic serial insignias.",
        lat: 43.76,
        lng: 11.25,
      },
    ];

    return { isEnabled: true, stages: defaultStages };
  }, [product, brandName]);

  // Keep the Leaflet canvas in sync with its container. Without this, tiles
  // render grey or misaligned whenever the container resizes after init
  // (desktop viewport changes, PDP band reflows, mobile orientation flips).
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

  // Initialize and update the Leaflet map whenever the map is ready or the active step changes.
  useEffect(() => {
    if (!isMapReady || !L || !mapRef.current) return;

    const currentStage = stages[activeStep] || stages[0];

    // Create the map instance if it doesn't exist.
    if (!leafletMapRef.current) {
      const map = L.map(mapRef.current, {
        zoomControl: false,
        attributionControl: false,
      }).setView([currentStage.lat, currentStage.lng], 5);

      L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png", {
        maxZoom: 18,
        subdomains: "abcd",
        tileSize: 512,
        zoomOffset: -1,
      }).addTo(map);

      leafletMapRef.current = map;
    }

    const map = leafletMapRef.current;

    // Fly to the active stage's location with a smooth animation.
    map.flyTo([currentStage.lat, currentStage.lng], 5, {
      duration: 1.5,
      easeLinearity: 0.25,
    });

    // Clear existing markers and polylines.
    markersRef.current.forEach((m) => map.removeLayer(m));
    markersRef.current = [];

    if (polylineRef.current) {
      map.removeLayer(polylineRef.current);
      polylineRef.current = null;
    }

    // Draw an animated golden dashed polyline connecting all stages.
    const routeLatLngs = stages.map((s) => [s.lat, s.lng] as [number, number]);
    if (routeLatLngs.length > 1) {
      const routePolyline = L.polyline(routeLatLngs, {
        color: "var(--gold)",
        weight: 2.5,
        dashArray: "8, 10",
        opacity: 0.85,
        smoothFactor: 1.0,
        className: "custom-leaflet-golden-route",
      }).addTo(map);

      polylineRef.current = routePolyline;
    }

    // Add markers for each stage, with the active one highlighted.
    stages.forEach((stage, idx) => {
      const isActive = idx === activeStep;

      const customIcon = L.divIcon({
        className: "custom-leaflet-pin",
        html: `
          <div style="position: relative; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center;">
            ${
              isActive
                ? '<div style="position: absolute; width: 30px; height: 30px; border-radius: 50%; border: 1.5px solid var(--gold); background: var(--gold-glow); animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>'
                : ""
            }
            <div style="width: ${isActive ? "14px" : "9px"}; height: ${
          isActive ? "14px" : "9px"
        }; border-radius: 50%; background: ${
          isActive ? "var(--gold)" : "#aaaaaa"
        }; border: 2px solid #000; box-shadow: ${
          isActive ? "0 0 14px var(--gold)" : "0 0 4px rgba(0,0,0,0.5)"
        }; cursor: pointer; transition: all 0.3s ease;"></div>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker([stage.lat, stage.lng], { icon: customIcon }).addTo(map);
      marker.on("click", () => setActiveStep(idx));
      markersRef.current.push(marker);
    });
  }, [isMapReady, activeStep, stages, L]);

  // Clean up the map instance on unmount.
  useEffect(() => {
    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  // If the sourcing map is disabled, hide the component.
  if (!isEnabled) {
    return null;
  }

  const handleZoomIn = () => {
    if (leafletMapRef.current) leafletMapRef.current.zoomIn();
  };

  const handleZoomOut = () => {
    if (leafletMapRef.current) leafletMapRef.current.zoomOut();
  };

  const activeStage = stages[activeStep] || stages[0];

  return (
    <div className="p-6 bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl text-left font-sans select-none animate-fadein">
      <style>{`
        @keyframes ping {
          75%, 100% { transform: scale(1.8); opacity: 0; }
        }
        @keyframes dashFlow {
          to { stroke-dashoffset: -36; }
        }
        .custom-leaflet-golden-route path {
          animation: dashFlow 2.5s linear infinite;
          filter: drop-shadow(0 0 6px var(--gold-glow-strong));
        }
      `}</style>

      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--border)]/40 pb-4 mb-4">
        <div className="flex items-center gap-2.5">
          <Compass size={16} className="text-[var(--gold)]" />
          <div className="text-left">
            <span className="text-[8px] uppercase tracking-[0.3em] text-[var(--gold)] font-bold block mb-0.5">
              {t("passport.provenance_label", "{brand} Provenance").replace("{brand}", brandName)}
            </span>
            {/* Kinetic supply route heading */}
            <KineticTitle
              text={t("passport.map_title", "Heritage Live GPS World Map & Supply Route")}
              as="h4"
              className="font-serif text-sm font-semibold text-[var(--text)]"
            />
          </div>
        </div>
        <span className="text-[8px] tracking-widest text-[var(--muted)] font-mono uppercase bg-[var(--bg)] px-2.5 py-1 border border-[var(--border)] rounded-md font-bold flex items-center gap-1">
          <Route size={10} className="text-[var(--gold)]" /> {stages.length} {t("passport.route_nodes", "Connected Route Nodes")}
        </span>
      </div>

      <p className="text-[11px] text-[var(--muted)] leading-relaxed font-light mb-5">
        {t("passport.map_intro", "Explore the geographical lifecycle of this creation. Follow the animated golden supply route connecting raw material origins, artisan workshops, and final assembly.")}
      </p>

      {/* Map Container */}
      <div className="relative aspect-[16/9] md:aspect-[21/9] w-full rounded-2xl border border-[var(--border)] bg-stone-950 overflow-hidden shadow-2xl">
        {mapError ? (
          <div className="absolute inset-0 bg-stone-950 z-20 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <WifiOff size={18} className="text-[var(--gold)]" />
            <span className="text-[var(--gold)] font-mono text-[9px] uppercase tracking-widest">
              {t("passport.map_error", "Live map could not be loaded. Check your connection and try again.")}
            </span>
            <button
              type="button"
              onClick={retryMap}
              className="mt-1 flex items-center gap-1.5 rounded-lg border border-[var(--gold)]/40 bg-[var(--gold)]/10 px-3.5 py-1.5 text-[9px] font-mono font-bold uppercase tracking-widest text-[var(--gold)] transition-colors hover:bg-[var(--gold)] hover:text-black cursor-pointer"
            >
              <RefreshCw size={11} />
              {t("passport.map_retry", "Retry")}
            </button>
          </div>
        ) : !isMapReady && (
          <div className="absolute inset-0 bg-stone-950/90 z-20 flex flex-col items-center justify-center gap-2 text-[var(--gold)] font-mono text-[9px] uppercase tracking-widest animate-pulse">
            <RefreshCw size={16} className="animate-spin" />
            <span>{t("passport.map_loading", "Loading High-Definition Satellite Map...")}</span>
          </div>
        )}

        <div ref={mapRef} className="w-full h-full z-10" />

        <div className="absolute top-3 left-3 z-20 bg-black/85 backdrop-blur-md border border-[var(--gold)]/40 px-3.5 py-1.5 rounded-xl text-[9px] text-[var(--gold)] font-mono font-bold tracking-wider pointer-events-none flex items-center gap-2 shadow-xl">
          <MapPin size={11} className="animate-pulse text-[var(--gold)]" />
          <span>{activeStage.location}</span>
        </div>

        <div className="absolute top-3 right-3 z-20 flex flex-col gap-1">
          <button
            type="button"
            onClick={handleZoomIn}
            className="w-7 h-7 bg-black/80 hover:bg-[var(--gold)] text-white hover:text-black border border-white/20 rounded-lg flex items-center justify-center cursor-pointer transition-colors shadow-md active:scale-95"
            title={t("passport.zoom_in", "Zoom In")}
          >
            <Plus size={14} />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            className="w-7 h-7 bg-black/80 hover:bg-[var(--gold)] text-white hover:text-black border border-white/20 rounded-lg flex items-center justify-center cursor-pointer transition-colors shadow-md active:scale-95"
            title={t("passport.zoom_out", "Zoom Out")}
          >
            <Minus size={14} />
          </button>
        </div>

        <div className="absolute bottom-2.5 right-3 z-20 flex items-center gap-1.5 text-[8px] uppercase tracking-widest text-white/50 font-mono pointer-events-none">
          <Globe size={11} className="animate-spin [animation-duration:12s] text-[var(--gold)]" />
          <span>{t("passport.tiles_note", "Realtime CartoDB HD Tiles")}</span>
        </div>
      </div>

      {/* Stage navigation steppers */}
      <div className="grid grid-cols-3 gap-2 mt-5 select-none">
        {stages.map((stage, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setActiveStep(idx)}
            className={`py-2.5 px-1 text-center rounded-xl border text-[8px] font-bold uppercase tracking-widest transition-all duration-300 cursor-pointer ${
              activeStep === idx
                ? "border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold)] font-extrabold shadow-sm"
                : "border-[var(--border)] text-[var(--text)]/60 hover:border-gray-400 bg-transparent"
            }`}
          >
            {t("passport.stage_n", "Stage {n}").replace("{n}", String(idx + 1))}
          </button>
        ))}
      </div>

      {/* Active stage details - Fully responsive layout */}
      <div className="mt-4 p-4 sm:p-5 border border-[var(--border)] bg-[var(--bg)]/40 rounded-2xl space-y-4 animate-fadein shadow-sm">
        {/* Stage header with structured responsive badge positioning */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between items-start border-b border-[var(--border)]/40 pb-3 gap-2.5">
          <div className="text-left space-y-1">
            <span className="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block">
              {t("passport.lifecycle_stage", "Current Lifecycle Stage")}
            </span>
            <h5 className="text-xs sm:text-sm font-bold text-[var(--text)] uppercase tracking-wider leading-snug">
              {activeStage.phase}
            </h5>
          </div>
          <div className="inline-flex items-center gap-1.5 text-[8px] uppercase tracking-wider text-green-600 bg-green-500/10 border border-green-500/20 px-3 py-1 rounded-full font-bold shrink-0 self-start sm:self-auto">
            <Leaf size={11} className="shrink-0" />
            <span>{activeStage.carbonOffset}</span>
          </div>
        </div>

        {/* Detailed lifecycle phase narrative */}
        <p className="text-xs text-[var(--muted)] leading-relaxed font-light text-left">
          {activeStage.details}
        </p>

        {/* Structured metadata cards for region and artisan */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 border-t border-[var(--border)]/40 pt-3 text-[9.5px] font-sans">
          <div className="p-3 bg-[var(--card-bg)]/80 border border-[var(--border)]/50 rounded-xl text-left space-y-1">
            <span className="text-[7.5px] uppercase tracking-wider text-[var(--muted)] font-bold block">
              {t("passport.region_country", "Region & Country")}
            </span>
            <span className="text-[10.5px] text-[var(--text)] font-semibold flex items-center gap-1.5">
              <MapPin size={12} className="text-[var(--gold)] shrink-0" />
              <span className="truncate">{activeStage.location}</span>
            </span>
          </div>

          <div className="p-3 bg-[var(--card-bg)]/80 border border-[var(--border)]/50 rounded-xl text-left space-y-1">
            <span className="text-[7.5px] uppercase tracking-wider text-[var(--muted)] font-bold block">
              {t("passport.master_artisan", "Master Artisan")}
            </span>
            <span className="text-[10.5px] text-[var(--text)] font-semibold flex items-center gap-1.5">
              <UserCheck size={12} className="text-green-500 shrink-0" />
              <span className="truncate">{activeStage.artisan}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AtelierSourcingMap;
