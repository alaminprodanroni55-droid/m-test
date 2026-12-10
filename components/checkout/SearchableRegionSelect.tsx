// components/checkout/SearchableRegionSelect.tsx
// This component provides a searchable dropdown for selecting a shipping region
// during checkout. It displays the list of available shipping zones, allows
// filtering by typing, and shows tax rate and shipping charge for each option.
// The selected region is highlighted and applied to the cart pricing calculation.

"use client";

import { useState, useEffect, useRef } from "react";
import { MapPin, ChevronDown, Search } from "lucide-react";
import type { ShippingZone } from "@/types/ecommerce";
import { useTranslation } from "@/context/LanguageContext";

interface SearchableRegionSelectProps {
  shippingZones: ShippingZone[];
  selectedRegionId: string;
  onSelectRegion: (zone: ShippingZone) => void;
  currency: string;
  placeholder?: string;
}

export function SearchableRegionSelect({
  shippingZones = [],
  selectedRegionId,
  onSelectRegion,
  placeholder,
}: SearchableRegionSelectProps) {
  const { t } = useTranslation();
  const resolvedPlaceholder = placeholder ?? t("checkout.regionSelectPlaceholder", "-- Select Delivery Region --");
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedZone = shippingZones.find((z) => z.id === selectedRegionId);

  // Close the dropdown when clicking outside or pressing Escape.
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Filter zones based on the search query.
  const filteredZones = shippingZones.filter((z) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return z.regionName.toLowerCase().includes(q);
  });

  return (
    <div className="relative w-full text-left font-sans select-none" ref={dropdownRef}>
      {/* Dropdown toggle button */}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`w-full bg-[var(--bg)] border rounded-xl px-3.5 py-3 text-xs flex items-center justify-between transition-all cursor-pointer ${
            selectedRegionId
              ? "border-[var(--gold)] text-[var(--text)] font-bold shadow-sm"
              : "border-[var(--border)] text-[var(--muted)] hover:border-[var(--gold)]/60"
          }`}
        >
          <span className="truncate flex items-center gap-2">
            <MapPin size={13} className={selectedRegionId ? "text-[var(--gold)]" : "text-[var(--muted)]"} />
            <span className={selectedZone ? "font-semibold text-[var(--text)]" : "text-[var(--muted)]"}>
              {selectedZone ? selectedZone.regionName : resolvedPlaceholder}
            </span>
          </span>
          <ChevronDown size={14} className={`text-[var(--muted)] transition-transform duration-300 ${isOpen ? "rotate-180 text-[var(--gold)]" : ""}`} />
        </button>

      {/* Dropdown content */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1.5 bg-[var(--card-bg)] border border-[var(--gold)]/40 rounded-2xl shadow-2xl z-50 p-2.5 space-y-2 animate-fadein">
          {/* Search input */}
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("checkout.regionSearchPlaceholder", "Type city, district or region...")}
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 pl-8 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-medium"
              autoFocus
            />
            <Search size={12} className="absolute left-2.5 top-2.5 text-[var(--muted)]" />
          </div>

          {/* Clean region list without inline tax or shipping surcharge clutter */}
            <div className="max-h-56 overflow-y-auto no-scrollbar divide-y divide-[var(--border)]/30 border border-[var(--border)]/40 rounded-xl">
              {filteredZones.length > 0 ? (
                filteredZones.map((zone) => {
                  const isSelected = zone.id === selectedRegionId;
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => {
                        onSelectRegion(zone);
                        setIsOpen(false);
                        setSearchQuery("");
                      }}
                      className={`w-full p-3 text-left hover:bg-[var(--gold)]/10 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected ? "bg-[var(--gold)]/15 font-bold text-[var(--gold)]" : "text-[var(--text)]"
                      }`}
                    >
                      <span className="text-xs truncate font-medium">📍 {zone.regionName}</span>
                      {isSelected && <span className="text-[11px] text-[var(--gold)] font-bold">✓</span>}
                    </button>
                  );
                })
              ) : (
                <div className="p-4 text-center text-xs text-[var(--muted)]">
                  {t("checkout.regionNoMatch", "No matching region found.")}
                </div>
              )}
            </div>
        </div>
      )}
    </div>
  );
}
