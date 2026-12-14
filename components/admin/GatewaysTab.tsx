// components/admin/GatewaysTab.tsx
// This client component provides an administrative interface for managing custom
// payment gateways such as mobile banking (bKash, Nagad), bank transfers, UPI,
// and other local payment methods. It includes a form to create or edit gateways
// with a structured instructions builder that supports title, paragraph, bullet,
// warning, and image blocks (including QR code upload). The component also lists
// all existing gateways with status toggle and delete actions.

"use client";

import React from "react";
import PaymentMethodTranslationsPanel, {
  type PaymentTranslationDraft,
  type PaymentTranslationField,
} from "@/components/admin/PaymentMethodTranslationsPanel";
import { Globe } from "lucide-react";
import type { AdminGatewayBlock } from "@/types/admin";

type GatewayBlockType = "title" | "paragraph" | "bullet" | "warning" | "image";

interface GatewayBlock {
  type: GatewayBlockType;
  content: string;
  bullets?: string[];
}

interface Gateway {
  id: string;
  name: string;
  accountInfo: string;
  instructions: string;
  enabled: boolean;
}

interface GatewaysTabProps {
  customGateways: Gateway[];
  deleteGateway: (gw: Gateway) => void;
  editingGateway: Gateway | null;
  gwBlocks: GatewayBlock[];
  handleCreateGateway: (e: React.FormEvent) => void;
  handleEditGatewayClick: (gw: Gateway) => void;
  handleGwDetailImageUpload: (bIdx: number, e: React.ChangeEvent<HTMLInputElement>) => void;
  isSavingTranslations: boolean;
  newGwAccount: string;
  newGwName: string;
  openTranslationsFor: (gw: Gateway) => void;
  closeTranslations: () => void;
  paymentTranslationDrafts: Record<string, PaymentTranslationDraft>;
  paymentTranslationsEdited: Record<string, boolean>;
  resetGatewayForm: () => void;
  saveGatewayTranslations: () => void;
  setGwBlocks: React.Dispatch<React.SetStateAction<GatewayBlock[]>>;
  setNewGwAccount: (value: string) => void;
  setNewGwName: (value: string) => void;
  setTranslationsActiveLang: (lang: string) => void;
  toggleGatewayStatus: (gw: Gateway) => void;
  translationsActiveLang: string;
  translationsGateway: Gateway | null;
  updatePaymentTranslationField: (lang: string, field: PaymentTranslationField, value: string) => void;
}

export default function GatewaysTab({
  customGateways,
  deleteGateway,
  editingGateway,
  gwBlocks,
  handleCreateGateway,
  handleEditGatewayClick,
  handleGwDetailImageUpload,
  isSavingTranslations,
  newGwAccount,
  newGwName,
  openTranslationsFor,
  closeTranslations,
  paymentTranslationDrafts,
  paymentTranslationsEdited,
  resetGatewayForm,
  saveGatewayTranslations,
  setGwBlocks,
  setNewGwAccount,
  setNewGwName,
  setTranslationsActiveLang,
  toggleGatewayStatus,
  translationsActiveLang,
  translationsGateway,
  updatePaymentTranslationField,
}: GatewaysTabProps) {
  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-sm text-left animate-fadein font-sans">
      <div className="border-b border-[var(--border)]/40 pb-4 mb-6">
        <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5">
          Local Banking Configurator
        </span>
        <h3 className="font-serif text-lg text-[var(--text)] font-semibold">
          Custom Mobile &amp; Local Banking Methods
        </h3>
        <p className="text-xs text-[var(--muted)] font-light mt-1">
          Add your own local payment methods (e.g., bKash, Zelle, UPI, M-Pesa,
          Bank Transfer) and merchant account numbers here.
        </p>
      </div>

      {/* Form for creating or editing a custom payment gateway */}
      <form onSubmit={handleCreateGateway} className="bg-[var(--bg)]/40 p-5 rounded-2xl border border-[var(--border)]/60 space-y-4 text-xs font-sans mb-6">
        <div className="flex justify-between items-center border-b border-[var(--border)]/40 pb-2">
          <span className="font-serif text-sm font-bold text-[var(--text)]">
            {editingGateway ? `Edit: ${editingGateway.name}` : "Create Custom Payment Gateway"}
          </span>
          {editingGateway && (
            <button type="button" onClick={resetGatewayForm} className="text-[9px] uppercase font-bold text-red-500 hover:underline">
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Method Name (e.g. Zelle, Venmo, Cash App)
            </label>
            <input
              type="text"
              required
              value={newGwName}
              onChange={(e) => setNewGwName(e.target.value)}
              placeholder="e.g. Zelle Instant Pay or Venmo"
              className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Account / Recipient Details
            </label>
            <input
              type="text"
              required
              value={newGwAccount}
              onChange={(e) => setNewGwAccount(e.target.value)}
              placeholder="e.g. pay@maison.com or $MaisonLuxury"
              className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none font-mono"
            />
          </div>
        </div>

        {/* Structured instructions builder with block types */}
        <div className="border-t border-[var(--border)]/60 pt-4 text-left">
          <div className="flex justify-between items-center mb-3">
            <span className="text-[9px] uppercase tracking-widest text-[var(--gold)] font-bold">
              Structured Instructions Builder ({gwBlocks.length})
            </span>
            <div className="flex gap-1 flex-wrap">
              {(["title", "paragraph", "bullet", "warning", "image"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setGwBlocks([...gwBlocks, { type, content: "", bullets: type === "bullet" ? [""] : undefined }])}
                  className="text-[8px] uppercase tracking-wider text-[var(--gold)] border border-[var(--gold)]/30 px-2 py-0.5 rounded hover:bg-[var(--gold)]/10 cursor-pointer"
                >
                  + {type}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 max-h-60 overflow-y-auto no-scrollbar">
            {gwBlocks.map((block: GatewayBlock, bIdx: number) => (
              <div key={bIdx} className="bg-[var(--card-bg)] border border-[var(--border)]/50 p-3 rounded-xl flex flex-col gap-1.5 relative text-left">
                {gwBlocks.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setGwBlocks(gwBlocks.filter((_, i) => i !== bIdx))}
                    className="absolute top-2 right-2 text-red-500 hover:text-red-700 text-xs font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                )}
                <span className="text-[8px] font-bold text-[var(--gold)] uppercase">Block #{bIdx + 1} ({block.type})</span>

                {/* Image block: URL input and file upload for QR code */}
                {block.type === "image" ? (
                  <div className="flex flex-col gap-2 text-left">
                    <div className="flex gap-1.5 items-center">
                      <input
                        type="url"
                        value={block.content}
                        onChange={(e) => {
                          const updated = [...gwBlocks];
                          updated[bIdx].content = e.target.value;
                          setGwBlocks(updated);
                        }}
                        placeholder="Enter Image / QR Code URL or click Upload..."
                        className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded px-2.5 py-1.5 text-xs text-[var(--text)] focus:outline-none"
                      />
                      <label className="px-3 py-1.5 border border-[var(--gold)]/30 hover:border-[var(--gold)] text-[8px] font-bold uppercase tracking-wider text-[var(--text)] hover:bg-[var(--gold)]/5 rounded cursor-pointer transition-all shrink-0 bg-[var(--bg)]">
                        Upload
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleGwDetailImageUpload(bIdx, e)}
                          className="hidden"
                        />
                      </label>
                    </div>
                    {block.content && (
                      <div className="relative aspect-[16/9] w-28 border border-[var(--border)]/60 rounded-lg bg-[var(--bg)] overflow-hidden shadow-inner p-1">
                        <img loading="lazy" decoding="async" src={block.content} alt="QR Code Preview" className="w-full h-full object-contain" />
                      </div>
                    )}
                  </div>
                ) : block.type !== "bullet" ? (
                  <textarea
                    rows={block.type === "paragraph" ? 2 : 1}
                    value={block.content}
                    onChange={(e) => {
                      const updated = [...gwBlocks];
                      updated[bIdx].content = e.target.value;
                      setGwBlocks(updated);
                    }}
                    placeholder={
                      block.type === "warning" ? "Enter warning/important note..." :
                      `Enter ${block.type} text...`
                    }
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded px-2.5 py-1.5 text-xs text-[var(--text)] focus:outline-none resize-none"
                  />
                ) : (
                  // Bullet list block: each bullet is a separate input
                  <div className="space-y-1.5">
                    {block.bullets?.map((bull: string, bullIdx: number) => (
                      <input
                        key={bullIdx}
                        type="text"
                        value={bull}
                        onChange={(e) => {
                          const updated = [...gwBlocks];
                          if (updated[bIdx].bullets) {
                            updated[bIdx].bullets![bullIdx] = e.target.value;
                            setGwBlocks(updated);
                          }
                        }}
                        placeholder={`Step #${bullIdx + 1} instruction...`}
                        className="w-full bg-[var(--bg)] border border-[var(--border)] rounded px-2.5 py-1 text-xs text-[var(--text)] focus:outline-none"
                      />
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setGwBlocks(prev =>
                          prev.map((b, i) =>
                            i === bIdx ? { ...b, bullets: [...(b.bullets || []), ""] } : b
                          )
                        );
                      }}
                      className="text-[8px] uppercase tracking-wider text-[var(--gold)] border border-[var(--gold)]/20 px-2 py-0.5 rounded cursor-pointer"
                    >
                      + Add Step
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="py-2.5 px-6 bg-[var(--gold)] text-black font-bold uppercase tracking-widest text-[9px] rounded-lg cursor-pointer hover:bg-white transition-colors"
        >
          {editingGateway ? "Update Payment Gateway" : "+ Add Custom Payment Gateway"}
        </button>
      </form>

      {/* Inline per-method translations panel */}
      {translationsGateway && (
        <div className="space-y-3 mb-6">
          <PaymentMethodTranslationsPanel
            open
            activeLang={translationsActiveLang}
            drafts={paymentTranslationDrafts}
            edited={paymentTranslationsEdited}
            isSaving={isSavingTranslations}
            baseName={translationsGateway.name}
            baseBlocks={(() => {
              try {
                const parsed = JSON.parse(translationsGateway.instructions) as unknown;
                if (Array.isArray(parsed)) return parsed as AdminGatewayBlock[];
              } catch {}
              return [{ type: "paragraph", content: translationsGateway.instructions || "" }];
            })()}
            onLangChange={setTranslationsActiveLang}
            onFieldChange={updatePaymentTranslationField}
            onClose={closeTranslations}
          />

          <button
            type="button"
            onClick={saveGatewayTranslations}
            disabled={isSavingTranslations}
            className="px-6 py-2.5 bg-[var(--gold)] text-black hover:bg-white text-[9.5px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)]"
          >
            {isSavingTranslations ? "Saving Translations..." : "Save Method Translations"}
          </button>
        </div>
      )}

      {/* List of existing gateways with edit, toggle status, and delete actions */}
      <div className="space-y-3">
        {customGateways.map((gw: Gateway) => (
          <div key={gw.id} className="p-4 border border-[var(--border)] bg-[var(--card-bg)] rounded-xl flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <span className="font-serif text-sm font-semibold text-[var(--text)] block">{gw.name}</span>
              <span className="font-mono text-xs text-[var(--gold)] block">{gw.accountInfo}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openTranslationsFor(gw)}
                title="Edit translations for this method"
                className={`px-2.5 py-1 rounded-full text-[8px] font-bold uppercase tracking-widest border cursor-pointer flex items-center gap-1 transition-all ${
                  translationsGateway?.id === gw.id
                    ? "bg-[var(--gold)] text-black border-[var(--gold)]"
                    : "bg-[var(--bg)] text-[var(--gold)] border-[var(--gold)]/30 hover:border-[var(--gold)]"
                }`}
              >
                <Globe size={10} /> Translations
              </button>
              <button
                type="button"
                onClick={() => handleEditGatewayClick(gw)}
                className="text-[9px] text-[var(--gold)] hover:underline font-bold cursor-pointer uppercase tracking-wider"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => toggleGatewayStatus(gw)}
                className={`px-3 py-1 rounded-full text-[8px] font-bold uppercase tracking-widest border cursor-pointer ${
                  gw.enabled ? "bg-green-500/10 text-green-600 border-green-500/30" : "bg-red-500/10 text-red-500 border-red-500/30"
                }`}
              >
                {gw.enabled ? "Active" : "Disabled"}
              </button>
              <button
                type="button"
                onClick={() => deleteGateway(gw)}
                className="text-[9px] text-red-500 hover:underline font-bold cursor-pointer uppercase tracking-wider"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
