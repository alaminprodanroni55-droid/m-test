// components/admin/ShippingTab.tsx
// This client component provides an administrative interface for managing
// shipping zones and tax rates. It allows admins to define region-specific
// shipping charges, VAT/tax percentages, and delivery time estimates (min/max
// business days). The component includes a form to create or edit zones and
// a table listing all configured zones with edit and delete actions. The
// default "zone-default" cannot be deleted to ensure fallback behavior.

"use client";

import React, { useState, useEffect } from "react";
import { Clock, Truck } from "lucide-react";
import type { ShippingTabProps, AdminShippingZone } from "@/types/admin";
import type { ShippingZone } from "@/types/ecommerce";

import { confirmAction } from "@/lib/confirm";

import AdminEmptyState from "@/components/admin/AdminEmptyState";
export default function ShippingTab({
  editingZone,
  handleCreateZone,
  handleEditZoneClick,
  newZoneName,
  newZoneShipping,
  newZoneTax,
  setEditingZone,
  setNewZoneName,
  setNewZoneShipping,
  setNewZoneTax,
  showToast,
  shippingZones = [],
  deleteShippingZone,
}: ShippingTabProps) {
  // Local state for delivery day range (min and max days) for the zone being edited.
  const [zoneMinDays, setZoneMinDays] = useState<number | "">(2);
  const [zoneMaxDays, setZoneMaxDays] = useState<number | "">(3);

  // Pre-populate the delivery day fields when editing an existing zone.
  useEffect(() => {
    if (editingZone) {
      setZoneMinDays(editingZone.deliveryDaysMin ?? 2);
      setZoneMaxDays(editingZone.deliveryDaysMax ?? 3);
    } else {
      setZoneMinDays(2);
      setZoneMaxDays(3);
    }
  }, [editingZone]);

  // Wraps the parent handleCreateZone to include delivery day range.
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Pass the zone-specific delivery days as an extra object to the parent handler.
    handleCreateZone(e, {
      deliveryDaysMin: Number(zoneMinDays || 2),
      deliveryDaysMax: Number(zoneMaxDays || 3),
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadein text-left font-sans select-none">
      {/* Left column: form for creating or editing a shipping zone */}
      <div className="lg:col-span-5 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 shadow-sm">
        <h3 className="font-serif text-lg text-[var(--text)] font-normal border-b border-[var(--border)] pb-3 mb-5">
          {editingZone ? `Edit: ${editingZone.regionName}` : "Configure Regional Delivery & Rules"}
        </h3>
        
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs font-sans">
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Region / City / Division Name
            </label>
            <input 
              type="text" 
              required 
              value={newZoneName} 
              onChange={(e) => setNewZoneName(e.target.value)} 
              placeholder="e.g., Dhaka City, California, or London" 
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--text)] focus:outline-none" 
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                VAT / Tax Rate (%)
              </label>
              <input 
                type="number" 
                step="0.01" 
                required 
                value={newZoneTax} 
                onChange={(e) => setNewZoneTax(e.target.value ? Number(e.target.value) : "")} 
                placeholder="e.g., 5" 
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--text)] focus:outline-none" 
              />
            </div>
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                Shipping Charge ($)
              </label>
              <input 
                type="number" 
                required 
                value={newZoneShipping} 
                onChange={(e) => setNewZoneShipping(e.target.value ? Number(e.target.value) : "")} 
                placeholder="e.g., 15" 
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--text)] focus:outline-none" 
              />
            </div>
          </div>

          {/* Zone-specific delivery day configuration */}
          <div className="p-3 bg-[var(--bg)]/50 border border-[var(--gold)]/30 rounded-2xl space-y-2">
            <span className="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block flex items-center gap-1">
              <Clock size={11} /> Zone Specific Delivery Speed (Days)
            </span>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[7.5px] uppercase font-bold text-[var(--muted)] mb-1">
                  Min Days (From)
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={zoneMinDays}
                  onChange={(e) => setZoneMinDays(e.target.value ? Number(e.target.value) : "")}
                  className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--text)] font-mono font-bold focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[7.5px] uppercase font-bold text-[var(--muted)] mb-1">
                  Max Days (To)
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  required
                  value={zoneMaxDays}
                  onChange={(e) => setZoneMaxDays(e.target.value ? Number(e.target.value) : "")}
                  className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--text)] font-mono font-bold focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Form actions: cancel/update when editing, or create when adding new */}
          {editingZone ? (
            <div className="flex gap-2 mt-2">
              <button 
                type="button" 
                onClick={() => {
                  setEditingZone(null);
                  setNewZoneName("");
                  setNewZoneTax("");
                  setNewZoneShipping("");
                  setZoneMinDays(2);
                  setZoneMaxDays(3);
                }} 
                className="w-1/2 py-2.5 border border-[var(--border)] text-[var(--text)] hover:text-white font-semibold uppercase tracking-widest rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="w-1/2 py-2.5 bg-[var(--gold)] text-black font-semibold uppercase tracking-widest rounded-xl hover:bg-white transition-colors cursor-pointer"
              >
                Update Rule
              </button>
            </div>
          ) : (
            <button 
              type="submit" 
              className="w-full py-3 bg-[var(--gold)] text-black font-bold uppercase tracking-widest rounded-xl mt-2 hover:bg-white transition-colors cursor-pointer"
            >
              + Publish Regional Zone
            </button>
          )}
        </form>
      </div>

      {/* Right column: list of active shipping zones */}
      <div className="lg:col-span-7 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm">
        <div className="p-6 border-b border-[var(--border)]">
          <h3 className="font-serif text-lg text-[var(--text)] font-normal">Active Shipping &amp; Tax Zones</h3>
          <p className="text-xs text-[var(--muted)] mt-1">These geographical rules govern product arrival timers and checkout calculations.</p>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--gold)] uppercase tracking-widest font-semibold bg-[var(--bg)]/30 text-[9px]">
                <th className="py-4 px-6">Region / City</th>
                <th className="py-4 px-6 text-center">Delivery Timeline</th>
                <th className="py-4 px-6 text-center">Shipping Charge</th>
                <th className="py-4 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]/60 font-light text-[11px]">
              {shippingZones?.length ? (
                shippingZones.map((zone: AdminShippingZone | ShippingZone) => (
                <tr key={zone.id} className="hover:bg-[var(--bg)]/10 transition-colors">
                  <td className="py-4 px-6 font-serif font-bold text-sm text-[var(--text)]">{zone.regionName}</td>
                  <td className="py-4 px-6 text-center font-mono text-[var(--gold)] font-bold">
                    ⚡ {(zone as ShippingZone).deliveryDaysMin ?? 2} - {(zone as ShippingZone).deliveryDaysMax ?? 3} Days
                  </td>
                  <td className="py-4 px-6 text-center font-serif font-semibold">
                    {zone.shippingCharge === 0 ? "FREE" : `$${zone.shippingCharge}`}
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <button 
                        type="button"
                        onClick={() => handleEditZoneClick(zone as AdminShippingZone)}
                        className="text-[var(--gold)] hover:underline font-bold cursor-pointer"
                      >
                        Edit
                      </button>
                      {/* Protect the default zone from deletion */}
                      {zone.id !== "zone-default" && (
                        <button 
                          type="button"
                          onClick={() => {
                            if (confirmAction(`Delete zone "${zone.regionName}"?`)) {
                              if (deleteShippingZone) deleteShippingZone(zone.id);
                              showToast("Shipping zone deleted.", "info");
                            }
                          }}
                          className="text-red-500 hover:underline font-bold cursor-pointer"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4}>
                    <AdminEmptyState
                      icon={Truck}
                      title="No shipping zones yet"
                      description="Add your first delivery region with its timeline and charge so checkout can calculate shipping."
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
