// components/admin/translations/PassportTranslationEditor.tsx
// Digital passport & provenance translation editor for the four certified
// provenance fields.

"use client";

import React, { useMemo } from "react";
import type { FC } from "react";
import type { PassportBase } from "./editorTypes";

interface PassportTranslationEditorProps {
  basePassport: PassportBase;
  value: string;
  dir: string;
  onChange: (next: string) => void;
}

const PASSPORT_FIELDS: Array<{ key: keyof PassportBase; label: string }> = [
  { key: "manufacturingDate", label: "Manufacturing Date" },
  { key: "factoryLocation", label: "Atelier / Factory Location" },
  { key: "masterArtisan", label: "Master Artisan" },
  { key: "certificationCode", label: "Certification Code" },
];

export const PassportTranslationEditor: FC<PassportTranslationEditorProps> = ({ basePassport, value, dir, onChange }) => {
  const details = useMemo<PassportBase>(() => {
    if (value) {
      try {
        const parsed = JSON.parse(value) as unknown;
        if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
          const record = parsed as PassportBase;
          return {
            manufacturingDate: record.manufacturingDate || "",
            factoryLocation: record.factoryLocation || "",
            masterArtisan: record.masterArtisan || "",
            certificationCode: record.certificationCode || "",
          };
        }
      } catch {}
    }
    return { ...basePassport };
  }, [value, basePassport]);

  const updateField = (key: keyof PassportBase, next: string) => {
    onChange(JSON.stringify({ ...details, [key]: next }));
  };

  const commonTextareaClass =
    "w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--gold)] outline-none";

  return (
    <div className="space-y-2.5">
      {PASSPORT_FIELDS.map(({ key, label }) => (
        <div key={key}>
          <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-bold block mb-1">
            {label}
          </span>
          <input
            dir={dir}
            type="text"
            value={details[key] || ""}
            placeholder={basePassport[key] || ""}
            onChange={(e) => updateField(key, e.target.value)}
            className={commonTextareaClass}
          />
        </div>
      ))}
    </div>
  );
};
