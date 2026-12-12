// components/AtelierMadeToMeasure.tsx
// This client component provides a Made-to-Measure (MTM) and bespoke tailoring
// configurator for products that support custom sizing. It includes an interactive
// human body or footwear measurement diagram with highlighted input fields,
// dynamic unit conversion (inches ↔ centimeters), and local storage persistence
// for saving patron measurement profiles. The component communicates the
// active state, specification label, and price premium to the parent component
// via the onMtmChange callback.

"use client";

/**
 * Made-to-Measure & Bespoke Tailoring Configurator
 * Provides interactive human anatomy / footwear measurement vector diagrams,
 * dynamic metric conversions (inches vs cm), and client measurement profile persistence.
 */

import { useState, useEffect, useRef, useMemo } from "react";
import { Ruler, ShieldCheck, Info, Bookmark, UserCheck, Check } from "lucide-react";
import type { Product } from "@/types/ecommerce";
import { useProducts } from "@/context/ProductsContext";
import { useTranslation } from "@/context/LanguageContext";

interface AtelierMadeToMeasureProps {
  product: Product;
  onMtmChange: (active: boolean, specsLabel: string, pricePremium: number) => void;
}

// Interactive body diagram component that highlights the currently focused input field.
function BodyDiagramSVG({ focusedInput, isSneakers, t }: { focusedInput: string | null; isSneakers: boolean; t: (path: string, fallback?: string) => string }) {
  if (isSneakers) {
    // Footwear diagram for sneaker products.
    return (
      <svg viewBox="0 0 200 120" className="w-full h-24 text-[var(--gold)] font-sans">
        {/* Foot outline */}
        <path
          d="M 30,60 C 30,35 60,25 100,25 C 140,25 170,35 175,55 C 180,75 160,95 120,95 C 70,95 30,85 30,60 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="opacity-30"
        />
        <path
          d="M 60,75 Q 100,60 130,78"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          className="opacity-20"
        />

        {/* Foot length highlight */}
        {focusedInput === "footLength" && (
          <g className="animate-fadein">
            <line x1="25" y1="60" x2="180" y2="60" stroke="#C5A880" strokeWidth="2" strokeDasharray="4 2" className="stroke-[var(--gold)]" />
            <circle cx="25" cy="60" r="4" fill="#C5A880" className="fill-[var(--gold)] animate-ping" />
            <circle cx="180" cy="60" r="4" fill="#C5A880" className="fill-[var(--gold)] animate-ping" />
            <text x="100" y="52" fill="#C5A880" fontSize="9" fontWeight="bold" textAnchor="middle" className="fill-[var(--gold)]">
              {t("pdpComm.mtm.svgHeelToToe", "HEEL TO TOE LENGTH")}
            </text>
          </g>
        )}

        {/* Ball girth highlight */}
        {focusedInput === "ballGirth" && (
          <g className="animate-fadein">
            <ellipse cx="135" cy="58" rx="12" ry="28" fill="rgba(197, 168, 128, 0.2)" stroke="#C5A880" strokeWidth="2" className="stroke-[var(--gold)] fill-[var(--gold-glow-soft)]" />
            <circle cx="135" cy="58" r="5" fill="#C5A880" className="fill-[var(--gold)] animate-ping" />
            <text x="135" y="20" fill="#C5A880" fontSize="9" fontWeight="bold" textAnchor="middle" className="fill-[var(--gold)]">
              {t("pdpComm.mtm.svgBallGirth", "BALL GIRTH")}
            </text>
          </g>
        )}

        {/* Arch type highlight */}
        {focusedInput === "archType" && (
          <g className="animate-fadein">
            <path d="M 65,75 Q 95,50 125,78" fill="none" stroke="#C5A880" strokeWidth="3" className="stroke-[var(--gold)] animate-pulse" />
            <circle cx="95" cy="60" r="4" fill="#C5A880" className="fill-[var(--gold)]" />
            <text x="95" y="42" fill="#C5A880" fontSize="9" fontWeight="bold" textAnchor="middle" className="fill-[var(--gold)]">
              {t("pdpComm.mtm.svgArch", "FOOT ARCH CONTOUR")}
            </text>
          </g>
        )}
      </svg>
    );
  }

  // Human body diagram for apparel products.
  return (
    <svg viewBox="0 0 200 160" className="w-full h-32 text-[var(--gold)] font-sans">
      {/* Upper body silhouette */}
      <g fill="none" stroke="currentColor" strokeWidth="1.2" className="opacity-25">
        <circle cx="100" cy="25" r="14" />
        <path d="M 94,39 L 94,45 M 106,39 L 106,45" />
        <path d="M 60,60 L 94,46 L 106,46 L 140,60 L 148,110 M 52,110 L 60,60" />
        <path d="M 72,60 L 75,120 L 125,120 L 128,60" />
      </g>

      {/* Shoulder width highlight */}
      {focusedInput === "shoulder" && (
        <g className="animate-fadein">
          <line x1="58" y1="58" x2="142" y2="58" stroke="#C5A880" strokeWidth="2.5" strokeDasharray="3 2" className="stroke-[var(--gold)]" />
          <circle cx="60" cy="58" r="4" fill="#C5A880" className="fill-[var(--gold)] animate-ping" />
          <circle cx="140" cy="58" r="4" fill="#C5A880" className="fill-[var(--gold)] animate-ping" />
          <text x="100" y="52" fill="#C5A880" fontSize="9" fontWeight="bold" textAnchor="middle" className="fill-[var(--gold)]">
            {t("pdpComm.mtm.svgShoulder", "SHOULDER WIDTH")}
          </text>
        </g>
      )}

      {/* Chest girth highlight */}
      {focusedInput === "chest" && (
        <g className="animate-fadein">
          <ellipse cx="100" cy="78" rx="28" ry="10" fill="rgba(197, 168, 128, 0.25)" stroke="#C5A880" strokeWidth="2" className="stroke-[var(--gold)] fill-[var(--gold-glow-soft)]" />
          <circle cx="100" cy="78" r="4" fill="#C5A880" className="fill-[var(--gold)] animate-ping" />
          <text x="100" y="64" fill="#C5A880" fontSize="9" fontWeight="bold" textAnchor="middle" className="fill-[var(--gold)]">
            {t("pdpComm.mtm.svgChest", "CHEST GIRTH")}
          </text>
        </g>
      )}

      {/* Sleeve length highlight */}
      {focusedInput === "sleeve" && (
        <g className="animate-fadein">
          <path d="M 140,60 L 148,110" stroke="#C5A880" strokeWidth="3" strokeDasharray="4 2" className="stroke-[var(--gold)]" />
          <circle cx="140" cy="60" r="3.5" fill="#C5A880" className="fill-[var(--gold)]" />
          <circle cx="148" cy="110" r="4" fill="#C5A880" className="fill-[var(--gold)] animate-ping" />
          <text x="155" y="85" fill="#C5A880" fontSize="9" fontWeight="bold" textAnchor="start" className="fill-[var(--gold)]">
            {t("pdpComm.mtm.svgSleeve", "SLEEVE")}
          </text>
        </g>
      )}

      {/* Total height highlight */}
      {focusedInput === "height" && (
        <g className="animate-fadein">
          <line x1="30" y1="10" x2="30" y2="150" stroke="#C5A880" strokeWidth="2" strokeDasharray="4 2" className="stroke-[var(--gold)]" />
          <line x1="22" y1="10" x2="38" y2="10" stroke="#C5A880" strokeWidth="2" className="stroke-[var(--gold)]" />
          <line x1="22" y1="150" x2="38" y2="150" stroke="#C5A880" strokeWidth="2" className="stroke-[var(--gold)]" />
          <circle cx="30" cy="10" r="3" fill="#C5A880" className="fill-[var(--gold)] animate-ping" />
          <circle cx="30" cy="150" r="3" fill="#C5A880" className="fill-[var(--gold)] animate-ping" />
          <text x="18" y="80" fill="#C5A880" fontSize="9" fontWeight="bold" textAnchor="middle" transform="rotate(-90 18 80)" className="fill-[var(--gold)]">
            {t("pdpComm.mtm.svgHeight", "TOTAL HEIGHT")}
          </text>
        </g>
      )}
    </svg>
  );
}

export function AtelierMadeToMeasure({ product, onMtmChange }: AtelierMadeToMeasureProps) {
  const [isActive, setIsActive] = useState(false);
  const [unit, setUnit] = useState<"in" | "cm">("in");
  const [fitStyle, setFitStyle] = useState<"slender" | "classic" | "relaxed">("classic");
  const [measurements, setMeasurements] = useState<Record<string, string>>({});
  const [focusedInput, setFocusedInput] = useState<string | null>(null);

  // Local storage saved profile states.
  const [hasSavedProfile, setHasSavedProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  const { storeSettings } = useProducts();
  const { t } = useTranslation();
  const mtmRate = Number((storeSettings as unknown as { mtmPercent?: number })?.mtmPercent ?? 25);
  
  // Calculate the dynamic premium price based on store settings rate
  const pricePremium = Math.round(product.price * (mtmRate / 100));
  const isSneakers = product.category === "Sneakers";

  // Define measurement fields based on product category.
  const measurementFields = useMemo(
    () => (isSneakers
      ? [
        { key: "footLength", label: t("pdpComm.mtm.fFootLength", "Foot Length"), guide: t("pdpComm.mtm.fFootLengthGuide", "Measure straight from the back of your heel to the tip of your longest toe.") },
        { key: "ballGirth", label: t("pdpComm.mtm.fBallGirth", "Ball Girth"), guide: t("pdpComm.mtm.fBallGirthGuide", "Wrap the measuring tape around the widest part of your foot ball comfortably.") },
        { key: "archType", label: t("pdpComm.mtm.fArchType", "Arch Type (Flat/Normal/High)"), guide: t("pdpComm.mtm.fArchTypeGuide", "Specify your foot arch contour profile (Flat, Normal, or High).") },
      ]
      : [
        { key: "shoulder", label: t("pdpComm.mtm.fShoulder", "Shoulder Width"), guide: t("pdpComm.mtm.fShoulderGuide", "Measure across the back from the tip of one shoulder bone to the other.") },
        { key: "chest", label: t("pdpComm.mtm.fChest", "Chest Girth"), guide: t("pdpComm.mtm.fChestGuide", "Wrap the tape horizontally around the fullest part of your chest.") },
        { key: "sleeve", label: t("pdpComm.mtm.fSleeve", "Sleeve Length"), guide: t("pdpComm.mtm.fSleeveGuide", "Measure from shoulder edge bone down to your wrist joint.") },
        { key: "height", label: t("pdpComm.mtm.fHeight", "Total Height"), guide: t("pdpComm.mtm.fHeightGuide", "Measure standing straight from top of head to floor.") },
      ]),
    [isSneakers, t]
  );

  // On mount, check if a saved MTM profile exists in localStorage.
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("maison_patron_mtm_profile");
        if (saved) {
          setHasSavedProfile(true);
        }
      } catch (error) {
        console.warn("[MTM] Failed to check saved profile in localStorage:", error);
      }
    }
  }, []);

  // Saves the current measurements, unit, and fit style to localStorage.
  const handleSaveProfile = () => {
    if (typeof window !== "undefined") {
      try {
        const payload = {
          measurements,
          unit,
          fitStyle,
          savedAt: new Date().toISOString(),
        };
        localStorage.setItem("maison_patron_mtm_profile", JSON.stringify(payload));
        setHasSavedProfile(true);
        setProfileSaved(true);
        setTimeout(() => setProfileSaved(false), 2500);
      } catch (error) {
        console.warn("[MTM] Failed to save body profile to localStorage:", error);
      }
    }
  };

  // Loads a saved profile from localStorage into the form.
  const handleLoadProfile = () => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("maison_patron_mtm_profile");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.measurements) setMeasurements(parsed.measurements);
          if (parsed.unit) setUnit(parsed.unit);
          if (parsed.fitStyle) setFitStyle(parsed.fitStyle);
        }
      } catch (error) {
        console.warn("[MTM] Failed to parse saved MTM body profile from localStorage:", error);
      }
    }
  };

  // Unit conversion handler: converts all numeric measurement values when toggling.
  const handleUnitToggle = (newUnit: "in" | "cm") => {
    if (newUnit === unit) return;

    setMeasurements((prev) => {
      const converted: Record<string, string> = {};
      Object.entries(prev).forEach(([key, val]) => {
        const num = parseFloat(val);
        if (!isNaN(num) && key !== "archType") {
          converted[key] = newUnit === "cm"
            ? (num * 2.54).toFixed(1)
            : (num / 2.54).toFixed(1);
        } else {
          converted[key] = val;
        }
      });
      return converted;
    });

    setUnit(newUnit);
  };

  const handleInputChange = (key: string, value: string) => {
    // Allow only numeric input for measurement fields except archType.
    if (key !== "archType" && value && !/^\d*\.?\d*$/.test(value)) return;
    setMeasurements((prev) => ({ ...prev, [key]: value }));
  };

  // Determines if all required fields are filled.
  const isFormComplete = measurementFields.every(
    (f) => measurements[f.key] && measurements[f.key].trim() !== ""
  );

  // Sends the MTM state to the parent component via onMtmChange.
  // Uses a ref to avoid redundant calls when the state hasn't changed.
  const lastStateRef = useRef("");
  useEffect(() => {
    if (!isActive) {
      if (lastStateRef.current !== "inactive") {
        onMtmChange(false, "", 0);
        lastStateRef.current = "inactive";
      }
      return;
    }

    if (isFormComplete) {
      const specsString =
        t("pdpComm.mtm.bespokeFit", "Bespoke Fit: {fit}").replace("{fit}", fitStyle.toUpperCase()) + " | " +
        measurementFields.map((f) => `${f.label}: ${measurements[f.key]}${f.key === "archType" ? "" : unit}`).join(", ");

      const currentStateKey = `active-complete-${specsString}-${pricePremium}`;
      if (lastStateRef.current !== currentStateKey) {
        onMtmChange(true, specsString, pricePremium);
        lastStateRef.current = currentStateKey;
      }
    } else {
      const currentStateKey = `active-pending-${pricePremium}`;
      if (lastStateRef.current !== currentStateKey) {
        onMtmChange(true, "Pending Specs", pricePremium);
        lastStateRef.current = currentStateKey;
      }
    }
  }, [isActive, isFormComplete, fitStyle, measurements, unit, pricePremium, onMtmChange, measurementFields, t]);

  return (
    <div className="p-6 bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl text-left font-sans select-none animate-fadein mt-6">
      <div className="flex items-start justify-between border-b border-[var(--border)]/40 pb-4 mb-4">
        <label className="flex items-start gap-3 cursor-pointer group">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => {
              setIsActive(e.target.checked);
              if (!e.target.checked) setMeasurements({});
            }}
            className="accent-[var(--gold)] w-4 h-4 cursor-pointer mt-1 shrink-0 focus:ring-1 focus:ring-[var(--gold)] focus:outline-none"
            aria-expanded={isActive}
            aria-controls="mtm-bespoke-form"
            aria-label={t("pdpComm.mtm.enableAria", "Enable bespoke made-to-measure tailoring option")}
          />
          <div className="text-left">
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-serif text-sm font-semibold text-[var(--text)] uppercase tracking-wider group-hover:text-[var(--gold)] transition-colors">
                {t("pdpComm.mtm.title", "Bespoke Made-to-Measure")}
              </span>
              <span className="text-[10px] text-[var(--gold)] font-bold font-serif">+${pricePremium.toLocaleString()}</span>
            </div>
            <span className="text-[10px] text-[var(--muted)] font-light leading-relaxed block mt-1">
              {t("pdpComm.mtm.desc", "Custom-tailored specifications handcrafted to your exact anatomical measurements.")}
            </span>
          </div>
        </label>
      </div>

      {isActive && (
        <div
          id="mtm-bespoke-form"
          role="region"
          aria-label={t("pdpComm.mtm.formAria", "Made-to-Measure measurement input form")}
          className="space-y-4 animate-fadein text-xs"
        >
          {/* Saved profile loader bar */}
          {hasSavedProfile && (
            <div className="p-2.5 bg-[var(--gold)]/10 border border-[var(--gold)]/30 rounded-xl flex items-center justify-between gap-2 animate-fadein">
              <span className="text-[9px] uppercase font-bold text-[var(--gold)] tracking-wider flex items-center gap-1.5">
                <UserCheck size={12} /> {t("pdpComm.mtm.profileDetected", "Saved Body Profile Detected")}
              </span>
              <button
                type="button"
                onClick={handleLoadProfile}
                className="px-3 py-1 bg-[var(--gold)] text-black text-[8.5px] font-bold uppercase tracking-wider rounded-lg hover:bg-white transition-all cursor-pointer shadow-sm active:scale-95"
              >
                {t("pdpComm.mtm.loadProfile", "1-Click Load Profile")}
              </button>
            </div>
          )}

          {/* Fit style and unit selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[var(--bg)]/40 p-3.5 rounded-xl border border-[var(--border)]/35">
            <div className="flex flex-col gap-1.5 w-full">
              <span className="text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold block text-left">
                {t("pdpComm.mtm.silhouetteLabel", "Silhouette Style:")}
              </span>
              <div className="grid grid-cols-3 gap-1 w-full" role="group" aria-label={t("pdpComm.mtm.fitProfileAria", "Bespoke fit profile selection")}>
                {(["slender", "classic", "relaxed"] as const).map((fit) => (
                  <button
                    key={fit}
                    type="button"
                    onClick={() => setFitStyle(fit)}
                    className={`py-2 text-[8px] uppercase tracking-wider font-bold border rounded transition-all cursor-pointer text-center truncate focus:outline-none ${
                      fitStyle === fit
                        ? "border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--gold)] font-black"
                        : "border-[var(--border)] text-[var(--text)]/60 bg-[var(--card-bg)] hover:border-gray-400"
                    }`}
                  >
                    {fit === "slender" ? t("pdpComm.mtm.fitSlender", "slender") : fit === "classic" ? t("pdpComm.mtm.fitClassic", "classic") : t("pdpComm.mtm.fitRelaxed", "relaxed")}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:items-end gap-1.5 w-full">
              <span className="text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold block text-left sm:text-right w-full">
                {t("pdpComm.mtm.unitLabel", "Measurement Unit:")}
              </span>
              <div className="flex border border-[var(--border)] rounded-md overflow-hidden bg-[var(--card-bg)] w-fit" role="group" aria-label={t("pdpComm.mtm.unitAria", "Measurement dimension units toggle")}>
                {(["in", "cm"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => handleUnitToggle(u)}
                    className={`px-3.5 py-2 text-[8px] font-bold uppercase transition-colors cursor-pointer focus:outline-none ${
                      unit === u ? "bg-[var(--gold)] text-black font-black" : "text-[var(--text)]/60 bg-transparent"
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Measurement inputs */}
          <div className="grid grid-cols-2 gap-3.5">
            {measurementFields.map((field) => (
              <div key={field.key} className="text-left space-y-1">
                <label
                  htmlFor={`mtm-field-${field.key}`}
                  className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold"
                >
                  {field.label} {field.key === "archType" ? "" : `(${unit})`}
                </label>
                <div className="relative">
                  <input
                    id={`mtm-field-${field.key}`}
                    type="text"
                    required
                    value={measurements[field.key] || ""}
                    onFocus={() => setFocusedInput(field.key)}
                    onBlur={() => setFocusedInput(null)}
                    onChange={(e) => handleInputChange(field.key, e.target.value)}
                    placeholder={field.key === "archType" ? t("pdpComm.mtm.archPlaceholder", "Normal") : unit === "in" ? t("pdpComm.mtm.placeholderIn", "e.g. 15.5") : t("pdpComm.mtm.placeholderCm", "e.g. 39.5")}
                    aria-describedby={`mtm-guide-${field.key}`}
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-mono font-bold tracking-wide"
                  />
                  <Ruler size={11} className="absolute right-2.5 top-3 text-[var(--muted)]/50" aria-hidden="true" />
                </div>
              </div>
            ))}
          </div>

          {/* Interactive body/foot diagram */}
          <div className="p-3 bg-black/60 border border-[var(--gold)]/30 rounded-2xl flex flex-col items-center justify-center relative overflow-hidden shadow-inner">
            <BodyDiagramSVG focusedInput={focusedInput} isSneakers={isSneakers} t={t} />
            <span className="text-[7.5px] uppercase tracking-widest text-[var(--gold)] font-mono block mt-1">
              {focusedInput ? t("pdpComm.mtm.activeTarget", "Active Target: {target}").replace("{target}", focusedInput.toUpperCase()) : t("pdpComm.mtm.clickToView", "Click any input field to view target area")}
            </span>
          </div>

          {/* Guidelines box */}
          <div
            aria-live="polite"
            aria-atomic="true"
            id="mtm-live-guidelines"
            className="p-3 bg-stone-50/5 border border-[var(--border)]/45 rounded-xl min-h-[50px] flex items-start gap-2.5 text-left transition-all duration-300"
          >
            <Info size={13} className="text-[var(--gold)] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5">
              <span className="text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold block">
                {focusedInput ? t("pdpComm.mtm.guidelinesFor", "{label} Sizing Guidelines").replace("{label}", measurementFields.find((f) => f.key === focusedInput)?.label || "") : t("pdpComm.mtm.guidelinesDefaultLabel", "Tailoring Guidelines")}
              </span>
              <p
                id={focusedInput ? `mtm-guide-${focusedInput}` : "mtm-guide-default"}
                className="text-[9px] text-[var(--muted)] leading-relaxed font-light"
              >
                {focusedInput
                  ? measurementFields.find((f) => f.key === focusedInput)?.guide
                  : t("pdpComm.mtm.guidelinesDefault", "Click any input box to view live measurement instructions on the diagram above.")}
              </p>
            </div>
          </div>

          {/* Validation and save profile actions */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
            {isFormComplete ? (
              <div className="p-2.5 bg-green-500/10 border border-green-500/20 rounded-xl flex items-center gap-2 flex-1 w-full" role="status">
                <ShieldCheck size={16} className="text-green-500 shrink-0" aria-hidden="true" />
                <p className="text-[9.5px] text-[var(--text)] font-bold uppercase tracking-wider text-left">
                  {t("pdpComm.mtm.validated", "Validated (+{amount})").replace("{amount}", "$" + pricePremium)}
                </p>
              </div>
            ) : (
              <p className="text-[8.5px] text-amber-600 font-bold uppercase tracking-wide text-left animate-pulse">
                {t("pdpComm.mtm.fillAll", "⚠️ Fill out all fields to validate specifications.")}
              </p>
            )}

            {isFormComplete && (
              <button
                type="button"
                onClick={handleSaveProfile}
                className="w-full sm:w-auto px-4 py-2 bg-[var(--bg)] hover:bg-[var(--gold)] text-[var(--gold)] hover:text-black border border-[var(--gold)]/40 text-[8.5px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0 active:scale-95"
              >
                {profileSaved ? <Check size={12} className="text-green-600" /> : <Bookmark size={12} />}
                {profileSaved ? t("pdpComm.mtm.profileSaved", "Profile Saved!") : t("pdpComm.mtm.saveProfile", "Save Body Profile")}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AtelierMadeToMeasure;
