// components/admin/AnalyticsConfigTab.tsx
// This client component provides an administrative interface for configuring
// analytics and tracking integrations for the store. It supports Google Analytics 4
// (GA4), Meta Facebook Pixel, and Google Tag Manager (GTM), with toggle switches
// for each service. The component fetches existing settings from the API on mount,
// allows the admin to update tracking IDs and enable/disable services, and includes
// a test event trigger to verify that tracking events are firing correctly.

"use client";

import React, { useState, useEffect } from "react";
import { BarChart3, Activity, Sparkles } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";
import {
  isValidFbPixelId,
  isValidGa4Id,
  isValidGtmContainerId,
} from "@/lib/settings-validation";

export default function AnalyticsConfigTab() {
  const { showToast } = useFeedback();

  // State for tracking IDs and service toggles.
  const [gaMeasurementId, setGaMeasurementId] = useState("");
  const [fbPixelId, setFbPixelId] = useState("");
  const [gtmContainerId, setGtmContainerId] = useState("");

  const [enableGa4, setEnableGa4] = useState(true);
  const [enableFbPixel, setEnableFbPixel] = useState(true);
  const [enableGtm, setEnableGtm] = useState(true);
  const [enableEcommerceEvents, setEnableEcommerceEvents] = useState(true);

  const [isSaving, setIsSaving] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load existing analytics settings from the API when the component mounts.
  useEffect(() => {
    fetch("/api/admin/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data) {
          setGaMeasurementId(data.gaMeasurementId || "");
          setFbPixelId(data.fbPixelId || "");
          setGtmContainerId(data.gtmContainerId || "");
          setEnableGa4(data.enableGa4 !== false);
          setEnableFbPixel(data.enableFbPixel !== false);
          setEnableGtm(data.enableGtm !== false);
          setEnableEcommerceEvents(data.enableEcommerceEvents !== false);
        }
        setIsLoaded(true);
      })
      .catch(() => {
        setIsLoaded(true);
        showToast("Could not load saved analytics settings. Refresh before saving to avoid overwriting stored IDs.", "error");
      });
  }, [showToast]);

  // Saves the current analytics configuration to the API.
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    const gaId = gaMeasurementId.trim();
    const pixelId = fbPixelId.trim();
    const gtmId = gtmContainerId.trim();
    if (gaId && !isValidGa4Id(gaId)) {
      showToast("GA4 Measurement ID must look like G-XXXXXXXXXX (e.g. G-1234567890).", "error");
      return;
    }
    if (pixelId && !isValidFbPixelId(pixelId)) {
      showToast("Facebook Pixel ID must be a numeric ID of 10-20 digits.", "error");
      return;
    }
    if (gtmId && !isValidGtmContainerId(gtmId)) {
      showToast("GTM Container ID must look like GTM-XXXXXXX (e.g. GTM-N12345X).", "error");
      return;
    }

    setIsSaving(true);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gaMeasurementId: gaMeasurementId.trim(),
          fbPixelId: fbPixelId.trim(),
          gtmContainerId: gtmContainerId.trim(),
          enableGa4,
          enableFbPixel,
          enableGtm,
          enableEcommerceEvents,
        }),
      });

      if (res.ok) {
        showToast("Analytics tracking IDs & options saved to database successfully!", "success");
      } else {
        showToast("Failed to save analytics settings.", "error");
      }
    } catch (_err) {
      showToast("Connection error with settings node.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  // Triggers a test event across enabled tracking services and reports which
  // ones actually received it, instead of claiming a blanket success.
  const handleTestEventTrigger = () => {
    if (typeof window === "undefined") return;
    const fired: string[] = [];

    if (enableGa4 && gaMeasurementId.trim() && window.gtag) {
      window.gtag("event", "test_admin_ping", { time: new Date().toISOString() });
      fired.push("GA4");
    }
    if (enableFbPixel && fbPixelId.trim() && window.fbq) {
      window.fbq("trackCustom", "AdminPingEvent", { timestamp: Date.now() });
      fired.push("Meta Pixel");
    }
    if (enableGtm && gtmContainerId.trim() && window.dataLayer) {
      window.dataLayer.push({ event: "admin_test_ping", time: new Date() });
      fired.push("GTM");
    }

    if (fired.length > 0) {
      showToast(`Test ping dispatched to: ${fired.join(", ")}.`, "info");
    } else {
      showToast("No tracking service fired. Check that IDs are saved, services are Active, and scripts loaded.", "error");
    }
  };

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-sm text-left animate-fadein font-sans space-y-6 select-none">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)]/40 pb-4">
        <div>
          <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5 flex items-center gap-1">
            <Sparkles size={11} className="text-[var(--gold)] animate-pulse" />
            Global Analytics &amp; Conversion Tracking
          </span>
          <h3 className="font-serif text-lg text-[var(--text)] font-semibold flex items-center gap-2">
            <BarChart3 size={20} className="text-[var(--gold)]" />
            Tracking Pixel &amp; Analytics Integrations
          </h3>
          <p className="text-xs text-[var(--muted)] font-light mt-1">
            Configure Google Analytics 4, Meta Facebook Pixel, and Google Tag Manager
            container IDs to enable direct shop tracking and conversion measurement.
          </p>
        </div>

        <button
          type="button"
          onClick={handleTestEventTrigger}
          className="px-4 py-2 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[var(--gold)] text-[9px] font-bold uppercase tracking-widest rounded-xl hover:bg-[var(--gold)]/10 transition-all cursor-pointer shrink-0 active:scale-95 shadow-sm"
        >
          ⚡ Fire Test Event
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Google Analytics 4 Configuration */}
        <div className="p-4 bg-[var(--bg)]/50 border border-[var(--border)] rounded-2xl space-y-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-[var(--gold)]" />
              <span className="text-xs font-serif font-bold text-[var(--text)]">Google Analytics 4 (GA4)</span>
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-[10px] font-bold uppercase tracking-wider text-[var(--gold)]">
              <input
                type="checkbox"
                checked={enableGa4}
                onChange={(e) => setEnableGa4(e.target.checked)}
                className="accent-[var(--gold)] w-4 h-4 cursor-pointer"
              />
              Active
            </label>
          </div>

          <div>
            <label className="block text-[8px] uppercase font-bold text-[var(--muted)] mb-1">
              GA4 Measurement ID (e.g. G-XXXXXXXXXX)
            </label>
            <input
              type="text"
              value={gaMeasurementId}
              onChange={(e) => setGaMeasurementId(e.target.value.trim())}
              placeholder="G-1234567890"
              className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-mono font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
            />
          </div>
        </div>

        {/* Meta Facebook Pixel Configuration */}
        <div className="p-4 bg-[var(--bg)]/50 border border-[var(--border)] rounded-2xl space-y-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-blue-500" />
              <span className="text-xs font-serif font-bold text-[var(--text)]">Meta Facebook Pixel</span>
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-[10px] font-bold uppercase tracking-wider text-blue-500">
              <input
                type="checkbox"
                checked={enableFbPixel}
                onChange={(e) => setEnableFbPixel(e.target.checked)}
                className="accent-blue-500 w-4 h-4 cursor-pointer"
              />
              Active
            </label>
          </div>

          <div>
            <label className="block text-[8px] uppercase font-bold text-[var(--muted)] mb-1">
              Facebook Pixel ID (e.g. 123456789012345)
            </label>
            <input
              type="text"
              value={fbPixelId}
              onChange={(e) => setFbPixelId(e.target.value.trim())}
              placeholder="123456789012345"
              className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-mono font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
            />
          </div>
        </div>

        {/* Google Tag Manager Configuration */}
        <div className="p-4 bg-[var(--bg)]/50 border border-[var(--border)] rounded-2xl space-y-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-emerald-500" />
              <span className="text-xs font-serif font-bold text-[var(--text)]">Google Tag Manager (GTM)</span>
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-[10px] font-bold uppercase tracking-wider text-emerald-500">
              <input
                type="checkbox"
                checked={enableGtm}
                onChange={(e) => setEnableGtm(e.target.checked)}
                className="accent-emerald-500 w-4 h-4 cursor-pointer"
              />
              Active
            </label>
          </div>

          <div>
            <label className="block text-[8px] uppercase font-bold text-[var(--muted)] mb-1">
              GTM Container ID (e.g. GTM-XXXXXXX)
            </label>
            <input
              type="text"
              value={gtmContainerId}
              onChange={(e) => setGtmContainerId(e.target.value.trim())}
              placeholder="GTM-N12345X"
              className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-mono font-bold text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
            />
          </div>
        </div>

        {/* E-Commerce Events Toggle */}
        <div className="p-4 bg-[var(--gold)]/10 border border-[var(--gold)]/30 rounded-2xl flex items-center justify-between">
          <div className="space-y-0.5 text-left">
            <span className="text-[10px] font-bold text-[var(--text)] uppercase tracking-wider block">
              Auto E-Commerce Event Dispatches
            </span>
            <p className="text-[9px] text-[var(--muted)] font-light">
              Automatically track Add to Cart, Begin Checkout, Purchase, and Product Views.
            </p>
          </div>
          <input
            type="checkbox"
            checked={enableEcommerceEvents}
            onChange={(e) => setEnableEcommerceEvents(e.target.checked)}
            className="accent-[var(--gold)] w-5 h-5 cursor-pointer"
          />
        </div>

        <button
          type="submit"
          disabled={isSaving || !isLoaded}
          className="px-8 py-3.5 bg-[var(--gold)] text-black hover:bg-white text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)]"
        >
          {isSaving ? "Saving Configuration..." : "Save Tracking Integration Settings"}
        </button>
      </form>
    </div>
  );
}
