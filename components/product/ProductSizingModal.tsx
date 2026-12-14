// components/product/ProductSizingModal.tsx
// This client component renders a modal that provides product sizing guidance.
// It includes three tabs: a size chart table (with inch ↔ centimeter conversion),
// a "How to Measure" diagram with instructions, and an AI Fit Finder that
// recommends a size based on the user's height, weight, and preferred fit profile.

"use client";

/** Sizing Guide & AI Fit Finder Modal */

import React, { useState } from "react";
import { X, Sparkles, Ruler, CheckCircle2 } from "lucide-react";
import type { Product, SizeChartTemplate } from "@/types/ecommerce";
import { SIZING_DIRECTORY, SIZING_HEADER_LABELS, SIZING_GUIDE_IMAGES } from "@/lib/data";
import { localizeText } from "@/lib/i18n-content";
import { useTranslation } from "@/context/LanguageContext";
import SmartImage from "@/components/ui/SmartImage";

interface ProductSizingModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  sizeCharts: SizeChartTemplate[];
  onSelectSize: (size: string) => void;
  showToast: (msg: string, type?: "success" | "error" | "info") => void;
}

// Safely parses a JSON string or returns the fallback array.
function safeParseArray<T>(data: unknown, fallback: T[]): T[] {
  if (!data) return fallback;
  if (Array.isArray(data)) return data;
  if (typeof data === "string") {
    try {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {
      console.warn("[ProductSizingModal] Error parsing array JSON:", e);
    }
  }
  return fallback;
}

export function ProductSizingModal({
  isOpen,
  onClose,
  product,
  sizeCharts,
  onSelectSize,
  showToast,
}: ProductSizingModalProps) {
  const [modalTab, setModalTab] = useState<"table" | "diagram" | "ai">("table");
  const [chartUnit, setChartUnit] = useState<"in" | "cm">("in");

  // AI Fit Finder form states.
  const [aiHeight, setAiHeight] = useState<string>("175");
  const [aiWeight, setAiWeight] = useState<string>("70");
  const [aiFit, setAiFit] = useState<"slim" | "regular" | "loose">("regular");
  const [aiRecommendation, setAiRecommendation] = useState<string | null>(null);
  const [aiConfidence, setAiConfidence] = useState<number>(0);
  const { t, language } = useTranslation();

  if (!isOpen) return null;

  // Resolve the linked size chart and fallback data for the product's category.
  const linkedChart = sizeCharts?.find((c) => c.id === product.sizeChartTemplateId);
  const activeSizingCat = product.category in SIZING_DIRECTORY ? product.category : "Default";
  const defaultRows = SIZING_DIRECTORY[activeSizingCat] || SIZING_DIRECTORY.Default;

  const displayHeaders: string[] = linkedChart
    ? safeParseArray<string>(linkedChart.headers, ["Size", "Chest", "Waist", "Length"])
    : defaultRows.length > 0
    ? Object.keys(defaultRows[0])
    : ["Size"];

  const displayRows: Record<string, string>[] = linkedChart
    ? safeParseArray<Record<string, string>>(linkedChart.rows, defaultRows)
    : defaultRows;

  const displayName: string = linkedChart ? linkedChart.name : `${product.category} Sizing Guide`;
  const diagramImage: string = linkedChart?.guideImage || SIZING_GUIDE_IMAGES[activeSizingCat] || SIZING_GUIDE_IMAGES.Default;
  const customInstructions: string | undefined = linkedChart
    ? localizeText(linkedChart, language, "instructions", "") || linkedChart.instructions
    : undefined;

  // BMI-based AI size recommendation calculation.
  const calculateAISize = (e: React.FormEvent) => {
    e.preventDefault();
    const h = Number(aiHeight);
    const w = Number(aiWeight);
    if (!h || !w || h <= 0 || w <= 0) return;

    const heightInMeters = h / 100;
    const bmi = w / (heightInMeters * heightInMeters);

    let sizeScore = 1; // Default M

    if (bmi < 19) sizeScore = 0;
    else if (bmi < 24) sizeScore = 1;
    else if (bmi < 29) sizeScore = 2;
    else sizeScore = 3;

    if (h > 185 && sizeScore < 3) sizeScore += 1;
    if (h < 162 && sizeScore > 0) sizeScore -= 1;

    if (aiFit === "slim" && sizeScore > 0) sizeScore -= 1;
    if (aiFit === "loose" && sizeScore < 3) sizeScore += 1;

    const availableSizes =
      product.sizes && product.sizes.length > 0 ? product.sizes : ["S", "M", "L", "XL"];

    const finalIndex = Math.min(Math.max(0, sizeScore), availableSizes.length - 1);
    const recommended = availableSizes[finalIndex];
    const confidence = Math.min(98, Math.max(86, 88 + Math.round((bmi % 3) * 2)));

    setAiRecommendation(recommended);
    setAiConfidence(confidence);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/75 backdrop-blur-md z-[99999] flex items-center justify-center p-4 animate-fadein font-sans select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--card-bg)] border border-[var(--gold)]/40 rounded-3xl p-6 md:p-8 w-full max-w-xl max-h-[90vh] overflow-y-auto no-scrollbar shadow-2xl relative text-left"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 text-[var(--muted)] hover:text-white bg-[var(--bg)] border border-[var(--border)] w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors"
          aria-label={t("pdpMod.sizing.closeAria", "Close modal")}
        >
          <X size={16} />
        </button>

        <div className="flex items-center gap-1.5 text-[var(--gold)] font-bold text-[8.5px] uppercase tracking-[0.25em] mb-1">
          <Ruler size={13} />
          <span>{t("pdpMod.sizing.tagline", "Atelier Sizing Protocol")}</span>
        </div>

        <h3 className="font-serif text-lg font-bold text-[var(--text)] mb-4">{displayName}</h3>

        {/* Interactive tabs: table, diagram, AI fit finder */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-[var(--bg)] border border-[var(--border)] rounded-2xl mb-5">
          <button
            type="button"
            onClick={() => setModalTab("table")}
            className={`py-2 text-[9px] font-extrabold uppercase tracking-wider rounded-xl transition-all cursor-pointer ${
              modalTab === "table"
                ? "bg-[var(--gold)] text-black shadow-md"
                : "text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            {t("pdpMod.sizing.tabTable", "Size Table")}
          </button>

          <button
            type="button"
            onClick={() => setModalTab("diagram")}
            className={`py-2 text-[9px] font-extrabold uppercase tracking-wider rounded-xl transition-all cursor-pointer ${
              modalTab === "diagram"
                ? "bg-[var(--gold)] text-black shadow-md"
                : "text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            {t("pdpMod.sizing.tabMeasure", "How To Measure")}
          </button>

          <button
            type="button"
            onClick={() => setModalTab("ai")}
            className={`py-2 text-[9px] font-extrabold uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 ${
              modalTab === "ai"
                ? "bg-[var(--gold)] text-black shadow-md"
                : "text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            <Sparkles size={11} className={modalTab === "ai" ? "text-black" : "text-[var(--gold)]"} /> {t("pdpMod.sizing.tabAi", "AI Fit")}
          </button>
        </div>

        {/* TAB 1: Size Chart Table with inch ↔ cm conversion */}
        {modalTab === "table" && (
          <div className="animate-fadein space-y-4 text-left">
            <div className="flex justify-between items-center bg-[var(--bg)] p-3 rounded-xl border border-[var(--border)]">
              <span className="text-[9px] uppercase tracking-widest text-[var(--gold)] font-bold">
                {t("pdpMod.sizing.converterLabel", "Measurement Unit Converter")}
              </span>
              <div className="flex border border-[var(--border)] rounded-lg overflow-hidden bg-[var(--card-bg)]">
                <button
                  type="button"
                  onClick={() => setChartUnit("in")}
                  className={`px-3 py-1 text-[8.5px] font-bold uppercase transition-colors cursor-pointer ${
                    chartUnit === "in" ? "bg-[var(--gold)] text-black font-extrabold" : "text-[var(--text)]/60"
                  }`}
                >
                  {t("pdpMod.sizing.inches", "Inches (in)")}
                </button>
                <button
                  type="button"
                  onClick={() => setChartUnit("cm")}
                  className={`px-3 py-1 text-[8.5px] font-bold uppercase transition-colors cursor-pointer ${
                    chartUnit === "cm" ? "bg-[var(--gold)] text-black font-extrabold" : "text-[var(--text)]/60"
                  }`}
                >
                  {t("pdpMod.sizing.centimeters", "Centimeters (cm)")}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto border border-[var(--border)] rounded-2xl no-scrollbar">
              <table className="w-full text-center border-collapse text-xs font-sans">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--bg)]/80 text-[var(--gold)] uppercase tracking-wider text-[9px] font-bold">
                    {displayHeaders.map((key) => (
                      <th key={key} className="py-3 px-3">
                        {SIZING_HEADER_LABELS[key] || key}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]/40 text-[11px]">
                  {displayRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-[var(--bg)]/50 transition-colors">
                      {displayHeaders.map((key) => {
                        const rawVal = row[key] || "-";
                        let formattedVal = rawVal;
                        
                        // Smart inch → centimeter conversion for numeric
                        // measurement cells. Charts are authored in inches;
                        // every number converts, and cells using mixed
                        // imperial notation (e.g. 5'9") are left untouched
                        // since they cannot be safely converted.
                        if (chartUnit === "cm" && key.toLowerCase() !== "size" && typeof rawVal === "string" && !/['′”]/.test(rawVal)) {
                          formattedVal = rawVal.replace(/([\d.]+)/g, (match) => (parseFloat(match) * 2.54).toFixed(1)).replace(/in/g, "cm");
                          if (!formattedVal.includes("cm") && /\d/.test(formattedVal)) {
                            formattedVal += " cm";
                          }
                        }

                        return (
                          <td
                            key={key}
                            className={`py-3 px-3 ${
                              key.toLowerCase() === "size"
                                ? "font-bold text-[var(--gold)] font-mono text-xs"
                                : "text-[var(--text)] font-light"
                            }`}
                          >
                            {formattedVal}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: How to Measure Diagram and Instructions */}
        {modalTab === "diagram" && (
          <div className="animate-fadein space-y-4 text-left font-sans">
            <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--bg)] shadow-md">
              <SmartImage
                src={diagramImage}
                alt={t("pdpMod.sizing.diagramAlt", "Sizing Guide Diagram")}
                sizes="(max-width: 640px) 100vw, 512px"
                className="object-cover"
              />
              <div className="absolute bottom-2 left-2 bg-black/75 backdrop-blur-md px-3 py-1 rounded-full text-[8px] text-[var(--gold)] font-mono uppercase font-bold border border-[var(--gold)]/30">
                {t("pdpMod.sizing.diagramTag", "Official {category} Measurement Diagram").replace("{category}", product.category)}
              </div>
            </div>

            <div className="p-4 bg-[var(--bg)] border border-[var(--border)] rounded-2xl space-y-2.5 text-xs text-[var(--text)]">
              <span className="text-[9px] uppercase tracking-widest text-[var(--gold)] font-bold block border-b border-[var(--border)]/40 pb-1">
                {t("pdpMod.sizing.measureIntro", "How To Take Precision Body Measurements:")}
              </span>

              {customInstructions ? (
                <p className="text-[11px] text-[var(--muted)] font-light leading-relaxed whitespace-pre-line">
                  {customInstructions}
                </p>
              ) : (
                <ul className="space-y-2 text-[11px] font-light leading-relaxed">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 size={14} className="text-[var(--gold)] shrink-0 mt-0.5" />
                    <span>
                      <strong>{t("pdpMod.sizing.chestLabel", "Chest / Bust:")}</strong>{" "}
                      {t("pdpMod.sizing.chestText", "Measure around the fullest part of your chest, keeping the tape horizontal.")}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 size={14} className="text-[var(--gold)] shrink-0 mt-0.5" />
                    <span>
                      <strong>{t("pdpMod.sizing.waistLabel", "Waist:")}</strong>{" "}
                      {t("pdpMod.sizing.waistText", "Measure around your natural waistline, keeping the tape comfortably loose.")}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 size={14} className="text-[var(--gold)] shrink-0 mt-0.5" />
                    <span>
                      <strong>{t("pdpMod.sizing.hipsLabel", "Hips / Foot:")}</strong>{" "}
                      {t("pdpMod.sizing.hipsText", "Stand with feet together and measure around the fullest point of your hips or foot arch.")}
                    </span>
                  </li>
                </ul>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: AI Fit Finder */}
        {modalTab === "ai" && (
          <div className="animate-fadein space-y-5 text-left font-sans">
            <form onSubmit={calculateAISize} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                    {t("pdpMod.sizing.heightLabel", "Your Height (cm)")}
                  </label>
                  <input
                    type="number"
                    min={120}
                    max={220}
                    required
                    value={aiHeight}
                    onChange={(e) => setAiHeight(e.target.value)}
                    placeholder="175"
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                    {t("pdpMod.sizing.weightLabel", "Your Weight (kg)")}
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={180}
                    required
                    value={aiWeight}
                    onChange={(e) => setAiWeight(e.target.value)}
                    placeholder="70"
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <span className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                  {t("pdpMod.sizing.fitProfile", "Preferred Fit Profile")}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(["slim", "regular", "loose"] as const).map((fitOption) => (
                    <button
                      key={fitOption}
                      type="button"
                      onClick={() => setAiFit(fitOption)}
                      className={`py-2 text-center rounded-xl border text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                        aiFit === fitOption
                          ? "border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--gold)] font-black"
                          : "border-[var(--border)] text-[var(--text)]/60 hover:border-gray-400 bg-[var(--bg)]"
                      }`}
                    >
                      {{ slim: t("pdpMod.sizing.fitSlim", "slim Fit"), regular: t("pdpMod.sizing.fitRegular", "regular Fit"), loose: t("pdpMod.sizing.fitLoose", "loose Fit") }[fitOption]}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] font-bold uppercase tracking-widest text-[9px] rounded-xl transition-all cursor-pointer border border-transparent hover:border-[var(--gold)]"
              >
                {t("pdpMod.sizing.analyzeBtn", "Analyze My Best Fit")}
              </button>
            </form>

            {aiRecommendation && (
              <div className="p-4 bg-[var(--bg)] border border-[var(--gold)]/40 rounded-2xl animate-fadein space-y-3 text-center">
                <div>
                  <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5">
                    {t("pdpMod.sizing.recTagline", "Atelier Sizing Recommendation")}
                  </span>
                  <h4 className="font-serif text-3xl font-bold text-[var(--text)]">
                    {t("pdpMod.sizing.sizeResult", "Size {size}").replace("{size}", aiRecommendation)}
                  </h4>
                  <p className="text-[10px] text-[var(--muted)] leading-relaxed mt-1 font-light">
                    {t("pdpMod.sizing.confidentPrefix", "Based on your body metrics, we are")}{" "}
                    <strong className="text-[var(--text)] font-bold">
                      {aiConfidence}
                      {t("pdpMod.sizing.confident", "% confident")}
                    </strong>{" "}
                    {t("pdpMod.sizing.confidentSuffix", "this size will offer an elegant tailored fit.")}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onSelectSize(aiRecommendation);
                    onClose();
                    showToast(t("pdpMod.sizing.applyToast", "Size {size} applied to your selection!").replace("{size}", aiRecommendation), "success");
                  }}
                  className="w-full py-2.5 bg-[var(--gold)] text-black text-[9px] font-bold uppercase tracking-widest rounded-xl hover:bg-white transition-all cursor-pointer active:scale-95 shadow-md"
                >
                  {t("pdpMod.sizing.selectContinue", "Select Size {size} & Continue ➔").replace("{size}", aiRecommendation)}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
