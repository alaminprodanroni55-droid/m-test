// components/admin/OutletsTab.tsx
// This client component provides an administrative interface for managing
// physical store outlets (flagship boutiques). It includes a form to add
// or edit outlets with fields for name, city, address, phone, and GPS
// coordinates (latitude/longitude). The component also displays a list
// of all registered outlets with edit and delete actions, and integrates
// with the outlets API for CRUD operations.

"use client";

import { Building2 } from "lucide-react";
/** Flagship Store Outlets Directory Manager */

import React from "react";
import type { StoreOutlet } from "@/types/ecommerce";

import { confirmAction } from "@/lib/confirm";

import AdminEmptyState from "@/components/admin/AdminEmptyState";
interface OutletsTabProps {
  editingOutlet: StoreOutlet | null;
  isLoadingOutlets: boolean;
  outletAddress: string;
  outletCity: string;
  outletLat: number | "";
  outletLng: number | "";
  outletName: string;
  outletPhone: string;
  outletsList: StoreOutlet[];
  setEditingOutlet: (outlet: StoreOutlet | null) => void;
  setOutletAddress: (value: string) => void;
  setOutletCity: (value: string) => void;
  setOutletLat: (value: number | "") => void;
  setOutletLng: (value: number | "") => void;
  setOutletName: (value: string) => void;
  setOutletPhone: (value: string) => void;
  setOutletsList: React.Dispatch<React.SetStateAction<StoreOutlet[]>>;
  showToast: (msg: string, type?: "success" | "error" | "info") => void;
}

export default function OutletsTab({
  editingOutlet,
  isLoadingOutlets,
  outletAddress,
  outletCity,
  outletLat,
  outletLng,
  outletName,
  outletPhone,
  outletsList,
  setEditingOutlet,
  setOutletAddress,
  setOutletCity,
  setOutletLat,
  setOutletLng,
  setOutletName,
  setOutletPhone,
  setOutletsList,
  showToast,
}: OutletsTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadein text-left font-sans">
      {/* Left column: form for adding or editing an outlet */}
      <div className="lg:col-span-5 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 shadow-sm">
        <div className="flex justify-between items-center border-b border-[var(--border)] pb-3 mb-5">
          <h3 className="font-serif text-lg text-[var(--text)] font-normal">
            {editingOutlet ? `Edit Outlet: ${editingOutlet.name}` : "Add Flagship Boutique Outlet"}
          </h3>
          {editingOutlet && (
            <button
              type="button"
              onClick={() => {
                setEditingOutlet(null);
                setOutletName("");
                setOutletCity("");
                setOutletAddress("");
                setOutletPhone("");
              }}
              className="text-[9px] uppercase font-bold text-red-500 hover:underline cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!outletName || !outletCity || !outletAddress) {
              showToast("Please complete outlet name, city and street address.", "error");
              return;
            }

            try {
              if (editingOutlet) {
                // Update an existing outlet via PATCH request.
                const res = await fetch("/api/outlets", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    id: editingOutlet.id,
                    name: outletName,
                    city: outletCity,
                    address: outletAddress,
                    phone: outletPhone,
                    lat: Number(outletLat),
                    lng: Number(outletLng),
                  }),
                });
                if (res.ok) {
                  const updated = await res.json();
                  setOutletsList((prev) => prev.map((o) => (o.id === editingOutlet.id ? updated : o)));
                  showToast("Boutique outlet updated!", "success");
                  setEditingOutlet(null);
                  setOutletName("");
                  setOutletCity("");
                  setOutletAddress("");
                  setOutletPhone("");
                }
              } else {
                // Create a new outlet via POST request.
                const res = await fetch("/api/outlets", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    name: outletName,
                    city: outletCity,
                    address: outletAddress,
                    phone: outletPhone,
                    lat: Number(outletLat),
                    lng: Number(outletLng),
                  }),
                });
                if (res.ok) {
                  const newOutlet = await res.json();
                  setOutletsList((prev) => [...prev, newOutlet]);
                  showToast("New Flagship Boutique Outlet created!", "success");
                  setOutletName("");
                  setOutletCity("");
                  setOutletAddress("");
                  setOutletPhone("");
                }
              }
            } catch (_err) {
              showToast("Failed to save outlet.", "error");
            }
          }}
          className="flex flex-col gap-4 text-xs font-sans"
        >
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Outlet / Boutique Name
            </label>
            <input
              type="text"
              required
              value={outletName}
              onChange={(e) => setOutletName(e.target.value)}
              placeholder="e.g. Maison Fifth Avenue"
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">City Name</label>
              <input
                type="text"
                required
                value={outletCity}
                onChange={(e) => setOutletCity(e.target.value)}
                placeholder="e.g. New York"
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">Phone Number</label>
              <input
                type="text"
                value={outletPhone}
                onChange={(e) => setOutletPhone(e.target.value)}
                placeholder="e.g. +1 (212) 555-0192"
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">Full Street Address</label>
            <input
              type="text"
              required
              value={outletAddress}
              onChange={(e) => setOutletAddress(e.target.value)}
              placeholder="e.g. 725 5th Ave, New York, NY 10022"
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1">GPS Latitude (Lat)</label>
              <input
                type="number"
                step="any"
                required
                value={outletLat}
                onChange={(e) => setOutletLat(e.target.value ? Number(e.target.value) : "")}
                placeholder="e.g. 40.7635"
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] font-mono focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1">GPS Longitude (Lng)</label>
              <input
                type="number"
                step="any"
                required
                value={outletLng}
                onChange={(e) => setOutletLng(e.target.value ? Number(e.target.value) : "")}
                placeholder="e.g. -73.9741"
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] font-mono focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-[var(--gold)] text-black font-semibold uppercase tracking-widest rounded-lg mt-2 hover:bg-white transition-colors cursor-pointer"
          >
            {editingOutlet ? "Update Boutique Outlet" : "+ Register Flagship Outlet"}
          </button>
        </form>
      </div>

      {/* Right column: list of active outlets */}
      <div className="lg:col-span-7 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm p-6">
        <div className="border-b border-[var(--border)] pb-3 mb-5">
          <h3 className="font-serif text-lg text-[var(--text)] font-normal">Active Flagship Outlets Directory</h3>
          <p className="text-xs text-[var(--muted)] mt-1">Official physical stores checked for GPS proximity and local product inventory.</p>
        </div>

        {isLoadingOutlets ? (
          <div className="py-16 text-center text-xs text-[var(--gold)] font-bold uppercase tracking-widest animate-pulse">
            Retrieving Flagship Outlets...
          </div>
        ) : outletsList.length > 0 ? (
          <div className="grid grid-cols-1 gap-3.5">
            {outletsList.map((outlet) => (
              <div key={outlet.id} className="p-4 border border-[var(--border)] rounded-2xl bg-[var(--bg)]/30 flex items-center justify-between gap-4">
                <div className="space-y-1 min-w-0 text-left">
                  <div className="flex items-center gap-2">
                    <h4 className="font-serif text-sm font-bold text-[var(--text)]">{outlet.name}</h4>
                    <span className="text-[8px] font-bold text-[var(--gold)] bg-[var(--gold)]/10 px-2 py-0.5 rounded-full uppercase">
                      {outlet.city}
                    </span>
                  </div>
                  <p className="text-[10px] text-[var(--muted)]">{outlet.address}</p>
                  <span className="text-[8px] font-mono text-[var(--gold)] block">
                    GPS: {outlet.lat}, {outlet.lng} {outlet.phone ? `· Phone: ${outlet.phone}` : ""}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      // Populate the form with the selected outlet's data for editing.
                      setEditingOutlet(outlet);
                      setOutletName(outlet.name);
                      setOutletCity(outlet.city);
                      setOutletAddress(outlet.address);
                      setOutletPhone(outlet.phone || "");
                      setOutletLat(outlet.lat);
                      setOutletLng(outlet.lng);
                    }}
                    className="px-3 py-1.5 border border-[var(--gold)]/30 text-[var(--gold)] hover:bg-[var(--gold)]/10 text-[8px] uppercase font-bold tracking-wider rounded-lg cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (confirmAction(`Remove outlet "${outlet.name}"?`)) {
                        try {
                          const res = await fetch(`/api/outlets?id=${outlet.id}`, { method: "DELETE" });
                          if (res.ok) {
                            setOutletsList((prev) => prev.filter((o) => o.id !== outlet.id));
                            showToast("Outlet deleted.", "info");
                          }
                        } catch (e) {
                          console.error("[OutletsTab] Error deleting outlet:", e);
                          showToast("Failed to delete outlet.", "error");
                        }
                      }
                    }}
                    className="px-3 py-1.5 border border-red-500/30 text-red-500 hover:bg-red-500/10 text-[8px] uppercase font-bold tracking-wider rounded-lg cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <AdminEmptyState
            icon={Building2}
            title="No flagship outlets yet"
            description="Register your physical boutiques with address and map coordinates to feature them on the storefront."
          />
        )}
      </div>
    </div>
  );
}
