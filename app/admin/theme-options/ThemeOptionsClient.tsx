// app/admin/theme-options/page.tsx
// This client component provides an administrative interface for customizing
// the store's appearance in real time. It exposes controls for colors, fonts,
// layout, component styles, and feature toggles. The page also includes
// import/export functionality for backing up and restoring theme configurations
// via JSON files or direct text input. Changes can be applied immediately to the
// preview and saved persistently using the ThemeContext.

"use client";

import { useState, useEffect } from "react";
import { useThemeSettings } from "@/context/ThemeContext";
import { useFeedback } from "@/context/FeedbackContext";
import type { LayoutOption, HeaderStyle, ButtonStyle, CardStyle } from "@/types/theme";
import { isValidThemeColor, toHexColor } from "@/lib/theme-settings";
import { Save, RotateCcw, Upload, Download, CheckCircle2, FileCode } from "lucide-react";

export default function ThemeOptionsPage() {
  const { settings, updateSetting, resetToDefaults, exportSettings, importSettings, isDirty, isSaving, saveSettings } = useThemeSettings();
  const { showToast, showConfirm } = useFeedback(); 
  const [importText, setImportText] = useState("");
  const [importSuccess, setImportSuccess] = useState(false);

  // Handles importing theme settings from a JSON string pasted into the textarea.
  const handleImportText = () => {
    if (!importText.trim()) {
      showToast("Please paste a valid JSON configuration.", "error");
      return;
    }

    const success = importSettings(importText);
    setImportSuccess(success);
    if (success) {
      showToast("Theme settings imported to live preview! Click 'Save Changes' to apply.", "success");
      setImportText("");
      setTimeout(() => setImportSuccess(false), 4000);
    } else {
      showToast("Invalid JSON format or corrupted theme configuration.", "error");
    }
  };

  // Handles importing theme settings from a .json file selected via the file input.
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".json")) {
      showToast("Please select a valid .json file.", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const success = importSettings(content);
        setImportSuccess(success);
        if (success) {
          showToast(`File "${file.name}" imported successfully! Click 'Save Changes' to apply.`, "success");
          setTimeout(() => setImportSuccess(false), 4000);
        } else {
          showToast("Failed to parse configuration from this JSON file.", "error");
        }
      }
    };
    reader.readAsText(file);
    e.target.value = ""; // Reset the file input value.
  };

  // Exports the current theme settings as a downloadable .json file.
  const handleExport = () => {
    const data = exportSettings();
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `maison-theme-settings-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Theme configuration exported as JSON file!", "info");
  };

  return (
    <div className="flex flex-col gap-8 animate-fadein text-left font-sans select-none">
      {/* Page header with title, subtitle, and action buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div>
          <h1 className="font-serif text-2xl md:text-3xl font-normal text-[var(--text)]">Theme Options</h1>
          <p className="text-xs text-[var(--muted)] mt-1 font-light">
            Customize your store&apos;s appearance in real-time. Changes apply instantly.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {isDirty && (
            <span className="text-[10px] uppercase tracking-widest text-amber-600 font-bold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse" />
              Unsaved Changes
            </span>
          )}
          <button
            type="button"
            onClick={() =>
              showConfirm({
                title: "Reset theme to defaults?",
                message: "All unsaved preview changes will be discarded and the default palette will be loaded. Click Save Changes afterwards to persist the defaults.",
                onConfirm: () => {
                  resetToDefaults();
                  showToast("Theme reset to defaults in preview. Click Save to apply.", "info");
                },
              })
            }
            className="px-4 py-2 border border-[var(--border)] hover:border-red-500 text-[var(--text)]/80 hover:text-red-500 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer active:scale-95"
          >
            <RotateCcw size={12} /> Reset Defaults
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={async () => {
              const ok = await saveSettings();
              showToast(
                ok
                  ? "Theme configuration applied and saved successfully."
                  : "Failed to save theme settings. Please try again.",
                ok ? "success" : "error"
              );
            }}
            className="px-6 py-2.5 bg-[var(--gold)] text-black hover:bg-black hover:text-[var(--gold)] text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Save size={12} /> {isSaving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {/* Main settings grid - three columns for colors, typography/layout, and components/features */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        
        {/* Color settings section */}
        <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl p-6 shadow-sm flex flex-col gap-4">
          <h3 className="font-serif text-base font-medium text-[var(--text)] border-b border-[var(--border)]/60 pb-2">Color Palette</h3>
          <div className="flex flex-col gap-3.5">
            <ColorPicker
              label="Primary Color"
              value={settings.primaryColor}
              onChange={(v) => updateSetting("primaryColor", v)}
            />
            <ColorPicker
              label="Secondary Color"
              value={settings.secondaryColor}
              onChange={(v) => updateSetting("secondaryColor", v)}
            />
            <ColorPicker
              label="Accent Color"
              value={settings.accentColor}
              onChange={(v) => updateSetting("accentColor", v)}
            />
          </div>
        </div>

        {/* Typography & layout settings */}
        <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl p-6 shadow-sm flex flex-col gap-4">
          <h3 className="font-serif text-base font-medium text-[var(--text)] border-b border-[var(--border)]/60 pb-2">Typography &amp; Layout</h3>
          <div className="flex flex-col gap-3.5">
            <SelectField
              label="Font Family"
              value={settings.fontFamily}
              options={[
                { label: "Inter (Default)", value: "Inter, sans-serif" },
                { label: "Playfair Display (Serif)", value: "'Playfair Display', serif" },
                { label: "Montserrat (Sans)", value: "'Montserrat', sans-serif" },
                { label: "System UI", value: "system-ui, sans-serif" },
              ]}
              onChange={(v) => updateSetting("fontFamily", v)}
            />
            <SelectField
              label="Layout"
              value={settings.layout}
              options={[
                { label: "Full Width", value: "full-width" },
                { label: "Boxed (1200px)", value: "boxed" },
              ]}
              onChange={(v) => updateSetting("layout", v as LayoutOption)}
            />
            <SelectField
              label="Header Style"
              value={settings.headerStyle}
              options={[
                { label: "Default (Static)", value: "default" },
                { label: "Overlay (Transparent)", value: "overlay" },
                { label: "Sticky (Fixed)", value: "sticky" },
              ]}
              onChange={(v) => updateSetting("headerStyle", v as HeaderStyle)}
            />
          </div>
        </div>

        {/* Component and feature toggles */}
        <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl p-6 shadow-sm flex flex-col gap-4">
          <h3 className="font-serif text-base font-medium text-[var(--text)] border-b border-[var(--border)]/60 pb-2">Components &amp; Features</h3>
          <div className="flex flex-col gap-3.5">
            <SelectField
              label="Button Style"
              value={settings.buttonStyle}
              options={[
                { label: "Rounded (Default)", value: "rounded" },
                { label: "Pill (Fully Rounded)", value: "pill" },
                { label: "Square (Sharp)", value: "square" },
              ]}
              onChange={(v) => updateSetting("buttonStyle", v as ButtonStyle)}
            />
            <SelectField
              label="Card Style"
              value={settings.cardStyle}
              options={[
                { label: "Shadow (Default)", value: "shadow" },
                { label: "Border Only", value: "border" },
                { label: "Elevated (Big Shadow)", value: "elevated" },
              ]}
              onChange={(v) => updateSetting("cardStyle", v as CardStyle)}
            />
            <div className="flex flex-col gap-2 pt-1">
              <ToggleSwitch
                label="Enable Dark Mode"
                checked={settings.enableDarkMode}
                onChange={(v) => updateSetting("enableDarkMode", v)}
              />
              <ToggleSwitch
                label="Enable Back to Top Button"
                checked={settings.enableBackToTop}
                onChange={(v) => updateSetting("enableBackToTop", v)}
              />
              <ToggleSwitch
                label="Enable Sticky Header"
                checked={settings.enableStickyHeader}
                onChange={(v) => updateSetting("enableStickyHeader", v)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Export / Import section */}
      <div className="mt-6 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Export box */}
        <div className="flex flex-col justify-between gap-4 p-5 bg-[var(--bg)]/40 border border-[var(--border)]/60 rounded-2xl">
          <div className="space-y-1">
            <h4 className="font-serif text-sm font-semibold text-[var(--text)] flex items-center gap-1.5">
              <Download size={14} className="text-[var(--gold)]" /> Export Theme Settings
            </h4>
            <p className="text-[10px] text-[var(--muted)] leading-relaxed">
              Download your current color scheme, typography, and button styles as a standalone `.json` backup file.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExport}
            className="self-start px-5 py-2.5 bg-transparent border border-[var(--gold)] text-[var(--gold)] hover:bg-[var(--gold)] hover:text-black text-[9.5px] font-bold uppercase tracking-widest rounded-xl transition-all flex items-center gap-2 cursor-pointer active:scale-95 shadow-sm"
          >
            <Download size={12} /> Download Backup (.JSON)
          </button>
        </div>

        {/* Import box: supports both file upload and direct text paste */}
        <div className="flex flex-col justify-between gap-4 p-5 bg-[var(--bg)]/40 border border-[var(--border)]/60 rounded-2xl">
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <h4 className="font-serif text-sm font-semibold text-[var(--text)] flex items-center gap-1.5">
                <Upload size={14} className="text-[var(--gold)]" /> Import Theme Configuration
              </h4>

              {/* File upload button */}
              <label className="px-3 py-1.5 bg-[var(--card-bg)] border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8.5px] font-bold uppercase tracking-wider text-[var(--gold)] rounded-xl cursor-pointer transition-all flex items-center gap-1 active:scale-95 shadow-xs">
                <FileCode size={11} /> Upload .JSON File
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
            <p className="text-[10px] text-[var(--muted)] leading-relaxed">
              Upload a backup `.json` file above or paste JSON code below to restore theme options.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <textarea
                rows={2}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder='Paste JSON here: {"primaryColor":"#C5A880", ...}'
                className="flex-1 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] resize-none font-mono"
              />
              <button
                type="button"
                onClick={handleImportText}
                className="px-4 py-2 bg-[var(--gold)] text-black hover:bg-white text-[9px] font-bold uppercase tracking-widest rounded-xl transition-all flex items-center gap-1.5 cursor-pointer self-start shrink-0 shadow-sm active:scale-95"
              >
                <Upload size={11} /> Apply
              </button>
            </div>

            {importSuccess && (
              <span className="text-[10px] text-green-600 font-bold flex items-center gap-1 animate-fadein">
                <CheckCircle2 size={12} /> Configuration validated and applied to preview!
              </span>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────

// A color picker with both a native color input and a text field for manual entry.
// The text field keeps a local draft so every keystroke registers; only valid
// colors are committed to the theme, while the invalid draft shows a red border.
export function ColorPicker({ label, value, onChange }: { label: string; value: string; onChange: (val: string) => void }) {
  const [draft, setDraft] = useState(value);

  // Re-sync the draft whenever the committed value changes externally
  // (reset to defaults, JSON import, or a saved value loading).
  useEffect(() => {
    setDraft(value);
  }, [value]);

  const draftValid = isValidThemeColor(draft);

  return (
    <div className="flex items-center justify-between gap-4">
      <label className="text-[10px] uppercase tracking-wider text-[var(--muted)] font-bold">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={toHexColor(value)}
          onChange={(e) => {
            setDraft(e.target.value);
            onChange(e.target.value);
          }}
          className="w-8 h-8 p-0 border border-[var(--border)] rounded cursor-pointer bg-transparent"
        />
        <input
          type="text"
          value={draft}
          onChange={(e) => {
            const next = e.target.value;
            setDraft(next);
            if (isValidThemeColor(next)) onChange(next);
          }}
          className={`w-20 bg-[var(--bg)] border rounded px-2 py-1 text-xs text-[var(--text)] focus:outline-none font-mono uppercase ${
            draftValid ? "border-[var(--border)] focus:border-[var(--gold)]" : "border-red-500"
          }`}
        />
      </div>
    </div>
  );
}

// A dropdown select field for choosing from predefined options.
function SelectField({ label, value, options, onChange }: { label: string; value: string; options: { label: string; value: string }[]; onChange: (val: string) => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <label className="text-[10px] uppercase tracking-wider text-[var(--muted)] font-bold">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-[var(--bg)] border border-[var(--border)] rounded px-3 py-1.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

// A toggle switch component for boolean settings.
function ToggleSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (val: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-[10px] uppercase tracking-wider text-[var(--muted)] font-bold">{label}</span>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-5 rounded-full transition-colors duration-300 cursor-pointer ${
          checked ? "bg-[var(--gold)]" : "bg-[var(--border)]"
        }`}
        role="switch"
        aria-checked={checked}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-md transition-transform duration-300 ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}
