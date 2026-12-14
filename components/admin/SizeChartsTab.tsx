// components/admin/SizeChartsTab.tsx
// This client component provides an administrative interface for managing
// size chart templates. These templates are used to associate sizing guides
// with products, allowing customers to view measurement tables and instructions.
// The component includes a form to create or edit a size chart (with fields for
// name, guide image, instructions, headers, and rows), and a list of existing
// templates with edit and delete actions.

"use client";

import { Ruler, Globe } from "lucide-react";
import "react";
import type { SizeChartsTabProps } from "@/types/admin";
import type { SizeChartTemplate } from "@/types/ecommerce";

import SizeChartTranslationsPanel from "@/components/admin/SizeChartTranslationsPanel";

import AdminEmptyState from "@/components/admin/AdminEmptyState";
export default function SizeChartsTab({
  chartNameInput = "",
  setChartNameInput,
  chartGuideImageInput = "",
  setChartGuideImageInput,
  chartInstructionsInput = "",
  setChartInstructionsInput,
  chartHeadersInput = "",
  setChartHeadersInput,
  chartRowsInput = [],
  setChartRowsInput,
  editingChart,
  handleAddChartRow,
  handleChartGuideImageUpload,
  handleCreateSizeChart,
  handleEditChartClick,
  isUploadingChartImg,
  resetChartForm,
  sizeCharts = [],
  deleteChart,
  translationsChart,
  translationsActiveLang,
  sizeChartTranslationDrafts,
  sizeChartTranslationsEdited,
  isSavingTranslations,
  openTranslationsFor,
  closeTranslations,
  setTranslationsActiveLang,
  updateSizeChartTranslationField,
  saveSizeChartTranslations,
}: SizeChartsTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadein text-left font-sans">
      {/* Left column: form for creating or editing a size chart */}
      <div className="lg:col-span-5 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 shadow-sm">
        <div className="flex justify-between items-center border-b border-[var(--border)] pb-3 mb-5">
          <h3 className="font-serif text-lg text-[var(--text)] font-normal">
            {editingChart ? `Edit: ${editingChart.name}` : "Create Sizing Template"}
          </h3>
          {editingChart && (
            <button
              type="button"
              onClick={resetChartForm}
              className="text-[9px] uppercase tracking-wider text-red-500 hover:underline font-bold cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>
        
        <form onSubmit={handleCreateSizeChart} className="flex flex-col gap-4 text-xs font-sans">
          {/* Chart name input */}
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1">
              Template Name (e.g. Standard Apparel Sizing Chart) *
            </label>
            <input 
              type="text" 
              required 
              value={chartNameInput || ""} 
              onChange={(e) => setChartNameInput && setChartNameInput(e.target.value)} 
              placeholder="e.g. Mens Luxury Footwear Chart" 
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text)] font-semibold focus:outline-none focus:border-[var(--gold)]" 
            />
          </div>

          {/* Guide image upload or URL */}
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Sizing Guide Diagram Image (Upload or URL)
            </label>
            <div className="flex gap-1.5 items-center">
              <input
                type="url"
                value={chartGuideImageInput || ""}
                onChange={(e) => setChartGuideImageInput(e.target.value)}
                placeholder="https://.../guide.jpg"
                className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none"
              />
              <label className="px-3 py-2 border border-[var(--gold)]/30 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--text)] rounded cursor-pointer transition-all shrink-0 bg-[var(--card-bg)]">
                {isUploadingChartImg ? "Uploading..." : "Upload Diagram"}
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploadingChartImg}
                  onChange={handleChartGuideImageUpload}
                  className="hidden"
                />
              </label>
            </div>
            {/* Preview the uploaded guide image */}
            {chartGuideImageInput && (
              <div className="mt-2 relative aspect-[16/9] w-24 rounded border border-[var(--border)] overflow-hidden bg-[var(--bg)]">
                <img loading="lazy" decoding="async" src={chartGuideImageInput} alt="Sizing Guide Preview" className="w-full h-full object-cover" />
              </div>
            )}
          </div>

          {/* Instructions text area */}
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--gold)] font-bold mb-1">
              How to Measure Instructions (Custom Text / Bullet Points)
            </label>
            <textarea
              rows={3}
              value={chartInstructionsInput || ""}
              onChange={(e) => setChartInstructionsInput && setChartInstructionsInput(e.target.value)}
              placeholder="e.g. Chest: Measure around fullest part of chest.&#10;Waist: Measure natural waistline."
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] resize-none font-light"
            />
          </div>

          {/* Column headers for the table */}
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Measurement Columns (Comma-separated)
            </label>
            <input 
              type="text" 
              required 
              value={chartHeadersInput || ""} 
              onChange={(e) => setChartHeadersInput(e.target.value)} 
              placeholder="Size, Chest, Length" 
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none" 
            />
            <p className="text-[8px] text-[var(--muted)] mt-1 uppercase tracking-wide">Enter table headers separated by comma.</p>
          </div>

          {/* Dynamic table rows builder */}
          <div className="border-t border-[var(--border)]/40 pt-4 mt-1">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[9px] uppercase tracking-widest text-[var(--gold)] font-bold">
                Table Rows ({chartRowsInput?.length || 0})
              </span>
              <button
                type="button"
                onClick={() => handleAddChartRow((chartHeadersInput || "").split(",").map((h) => h.trim()).filter(Boolean))}
                className="text-[8px] uppercase tracking-widest text-[var(--gold)] border border-[var(--gold)]/30 px-2 py-0.5 rounded hover:bg-[var(--gold)]/10 cursor-pointer"
              >
                + Add Row
              </button>
            </div>

            <div className="flex flex-col gap-2 max-h-44 overflow-y-auto no-scrollbar">
              {chartRowsInput?.map((row: Record<string, string>, rIdx: number) => {
                const activeHeaders = (chartHeadersInput || "").split(",").map((h) => h.trim()).filter(Boolean);
                return (
                  <div key={rIdx} className="bg-[var(--bg)]/40 p-3 rounded-xl border border-[var(--border)]/30 flex flex-col gap-2 relative">
                    {/* Delete row button */}
                    {chartRowsInput.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setChartRowsInput(chartRowsInput.filter((_, i) => i !== rIdx))}
                        className="absolute top-2 right-2 text-red-500 hover:text-red-700 text-xs font-bold cursor-pointer"
                      >
                        ×
                      </button>
                    )}
                    <span className="text-[8px] font-bold text-[var(--gold)] uppercase">Row #{rIdx + 1}</span>
                    <div className="grid grid-cols-2 gap-2">
                      {activeHeaders.map((header: string) => (
                        <div key={header}>
                          <label className="block text-[7px] uppercase tracking-wider text-[var(--muted)] font-semibold mb-0.5">{header}</label>
                          <input
                            type="text"
                            required
                            value={row[header] || ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              setChartRowsInput((prev) => {
                                const updated = [...prev];
                                updated[rIdx] = { ...updated[rIdx], [header]: val };
                                return updated;
                              });
                            }}
                            className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-2 py-1 text-[9px] text-[var(--text)] focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Submit button */}
          <button type="submit" className="w-full py-2.5 bg-[var(--gold)] text-black font-semibold uppercase tracking-widest rounded-lg mt-2 hover:bg-white hover:text-black transition-colors cursor-pointer">
            {editingChart ? "Update Specification Field" : "Save Specification Field"}
          </button>
        </form>
      </div>

      {translationsChart && (
        <div className="lg:col-span-12 space-y-3">
          <SizeChartTranslationsPanel
            open
            activeLang={translationsActiveLang}
            drafts={sizeChartTranslationDrafts}
            edited={sizeChartTranslationsEdited}
            isSaving={isSavingTranslations}
            baseName={translationsChart.name}
            baseInstructions={translationsChart.instructions || ""}
            onLangChange={setTranslationsActiveLang}
            onFieldChange={updateSizeChartTranslationField}
            onClose={closeTranslations}
          />
          <button
            type="button"
            onClick={saveSizeChartTranslations}
            disabled={isSavingTranslations}
            className="px-6 py-2.5 bg-[var(--gold)] text-black hover:bg-white text-[9.5px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)]"
          >
            {isSavingTranslations ? "Saving Translations..." : "Save Template Translations"}
          </button>
        </div>
      )}

      {/* Right column: list of existing size chart templates */}
      <div className="lg:col-span-7 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm">
        <div className="p-6 border-b border-[var(--border)]">
          <h3 className="font-serif text-lg text-[var(--text)] font-normal">Active Sizing Templates Registry</h3>
          <p className="text-xs text-[var(--muted)] mt-1">Templates available to link with new masterpieces.</p>
        </div>
        
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {sizeCharts && sizeCharts.length > 0 ? (
            sizeCharts.map((chart: SizeChartTemplate) => (
              <div key={chart.id} className="p-4 border border-[var(--border)]/60 rounded-xl bg-[var(--bg)]/35 flex flex-col justify-between relative group">
                <div className="absolute top-3 right-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openTranslationsFor(chart)}
                    title="Edit translations for this template"
                    className={`px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-widest border cursor-pointer flex items-center gap-1 transition-all ${
                      translationsChart?.id === chart.id
                        ? "bg-[var(--gold)] text-black border-[var(--gold)]"
                        : "bg-[var(--bg)] text-[var(--gold)] border-[var(--gold)]/30 hover:border-[var(--gold)]"
                    }`}
                  >
                    <Globe size={9} /> Translations
                  </button>
                  {/* Edit and delete buttons */}
                  <button
                    type="button"
                    onClick={() => handleEditChartClick(chart)}
                    className="text-[10px] font-bold text-[var(--gold)] hover:underline cursor-pointer uppercase tracking-wider"
                    title="Edit template"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteChart(chart)}
                    className="text-[10px] font-bold text-red-500 hover:underline cursor-pointer uppercase tracking-wider"
                    title="Delete template"
                  >
                    Delete
                  </button>
                </div>

                <div>
                  <span className="text-[9px] uppercase tracking-widest text-[var(--gold)] font-bold">Chart Template</span>
                  <h4 className="font-serif text-sm font-semibold text-[var(--text)] mt-1">{chart.name}</h4>
                  <p className="text-[10px] text-[var(--muted)] mt-2 font-mono leading-relaxed">
                    Columns: {Array.isArray(chart.headers) ? chart.headers.join(", ") : chart.headers}
                  </p>
                  {chart.instructions && (
                    <p className="text-[9px] text-[var(--gold)] mt-1.5 font-sans italic line-clamp-2">
                      Instructions: {chart.instructions}
                    </p>
                  )}
                  <p className="text-[9px] text-[var(--muted)] mt-1 font-sans">
                    Rows: {Array.isArray(chart.rows) ? chart.rows.length : 0} size levels configured
                  </p>
                </div>
              </div>
            ))
          ) : (
            <div className="sm:col-span-2">
              <AdminEmptyState
                icon={Ruler}
                title="No sizing charts yet"
                description="Create brand-specific size guides and attach them to products for confident shopping."
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
