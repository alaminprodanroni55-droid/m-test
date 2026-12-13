// components/admin/ProductFormModal.tsx
// Client modal for creating and editing products (masterpieces) in the admin
// dashboard. The modal now acts purely as a shell: form state lives in the
// Zustand store (useProductFormStore), each numbered section is a standalone
// component under ./product-form/, and uploads flow through the shared
// uploadFile helper. See ./product-form/* for section implementations.

"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useProductFormStore } from "@/stores/useProductFormStore";
import type { ProductFormModalProps } from "@/types/admin";
import FormSection from "./product-form/FormSection";
import BasicInfoSection from "./product-form/BasicInfoSection";
import VariantsSection from "./product-form/VariantsSection";
import FormAttributesSection from "./product-form/FormAttributesSection";
import SkuMatrixSection from "./product-form/SkuMatrixSection";
import TaxonomySection from "./product-form/TaxonomySection";
import RichDetailsSection from "./product-form/RichDetailsSection";
import ProductTabsSection from "./product-form/ProductTabsSection";
import BundleDiscountsSection from "./product-form/BundleDiscountsSection";
import CompleteTheLookSection from "./product-form/CompleteTheLookSection";
import PersonalizationSection from "./product-form/PersonalizationSection";
import StatusFlagsSection from "./product-form/StatusFlagsSection";
import FbtSection from "./product-form/FbtSection";
import OutletServicesSection from "./product-form/OutletServicesSection";
import BnplSection from "./product-form/BnplSection";
import TrustBadgesSection from "./product-form/TrustBadgesSection";
import ThreeSixtySection from "./product-form/ThreeSixtySection";
import WebArSection from "./product-form/WebArSection";
import DigitalPassportSection from "./product-form/DigitalPassportSection";
import SourcingSection from "./product-form/SourcingSection";
import ProductTranslationsSection from "./product-form/ProductTranslationsSection";
import { Globe } from "lucide-react";

// Form signature for the dirty-guard with UI-only translations state
// (panel visibility, focus target, active language tab) excluded, so merely
// browsing the translations panel never counts as an edit; actual field edits
// flip translationsEdited and stay in the check.
const formSignature = () => {
  const {
    translationsPanelOpen,
    translationsFocusField,
    translationsActiveLang,
    ...rest
  } = useProductFormStore.getState();
  void translationsPanelOpen;
  void translationsFocusField;
  void translationsActiveLang;
  return JSON.stringify(rest);
};

export default function ProductFormModal({
  isOpen,
  onClose,
  onSaveSuccess,
  existingCategories = [],
  sizeCharts = [],
  outletsList = [],
  products = [],
}: ProductFormModalProps) {
  // Bind to the Zustand store for all form state and actions.
  const form = useProductFormStore();

  // Snapshot the form when the modal opens so closing can detect unsaved
  // edits — a stray backdrop click must not silently destroy work. UI-only
  // translations state (panel visibility, focus target, active language tab)
  // is excluded so merely browsing the translations panel never counts as an
  // edit; actual field edits flip translationsEdited and stay in the check.
  const formSnapshotRef = useRef("");
  useEffect(() => {
    if (isOpen) {
      formSnapshotRef.current = formSignature();
    }
  }, [isOpen]);

  const confirmDiscard = useCallback(() => {
    const isDirty = formSignature() !== formSnapshotRef.current;
    if (isDirty && !window.confirm("You have unsaved changes to this masterpiece. Discard them?")) {
      return false;
    }
    return true;
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (!confirmDiscard()) return;
      onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose, confirmDiscard]);

  if (!isOpen) return null;

  // Validation and saving live in useAdminProductWorkspace (onSaveSuccess) —
  // this shell only forwards the submit event so error messages stay in one place.
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSuccess();
  };

  const requestClose = () => {
    if (!confirmDiscard()) return;
    onClose();
  };

  return (
    <>
      <div onClick={requestClose} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[300] animate-fadein" />
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[95%] max-w-xl h-[85vh] overflow-y-auto no-scrollbar bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 shadow-2xl z-[350] animate-fadein text-left font-sans select-none">

        {/* Modal Header */}
        <div className="flex justify-between items-center mb-5 pb-3 border-b border-[var(--border)]">
          <h3 className="font-serif text-lg font-medium text-[var(--text)]">
            {form.editingProduct ? `Edit Masterpiece: ${form.editingProduct.title}` : "Add New Masterpiece"}
          </h3>
          <button type="button" onClick={requestClose} className="text-[var(--muted)] hover:text-white cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6 text-xs font-sans">

          {/* Content Translations (edit mode only): one top-level launcher
              opens the inline panel; translations need a saved product id. */}
          {form.editingProduct && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() =>
                  form.translationsPanelOpen
                    ? form.closeTranslationsPanel()
                    : form.openTranslationsPanel()
                }
                className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl border font-bold uppercase tracking-widest text-[10px] transition-colors cursor-pointer ${
                  form.translationsPanelOpen
                    ? "bg-[var(--bg)] text-[var(--text)] border-[var(--gold)]/60"
                    : "bg-transparent text-[var(--gold)] border-[var(--gold)]/50 hover:bg-[var(--gold)]/10"
                }`}
              >
                <Globe size={13} />
                {form.translationsPanelOpen ? "Hide Content Translations" : "Content Translations"}
              </button>
              {form.translationsPanelOpen && <ProductTranslationsSection />}
            </div>
          )}

          <FormSection n={1} title="Basic Product Identity & Base Price" first>
            <BasicInfoSection />
          </FormSection>

          <FormSection n={2} title="Variants, Attributes & Stock Combo Matrix">
            <VariantsSection />
            <FormAttributesSection />
            <SkuMatrixSection />
          </FormSection>

          <FormSection n={3} title="Taxonomy & Sizing Directory" gap="3">
            <TaxonomySection existingCategories={existingCategories} sizeCharts={sizeCharts} />
          </FormSection>

          <FormSection n={4} title="Premium Specs Layout & Custom Tabs">
            <RichDetailsSection />
            <ProductTabsSection />
          </FormSection>

          <FormSection n={5} title="Bundle Builder & Complete the Look" gap="3">
            <BundleDiscountsSection />
            <CompleteTheLookSection products={products} />
          </FormSection>

          <FormSection n={6} title="Personalization & Bespoke Tailoring" gap="3">
            <PersonalizationSection />
          </FormSection>

          <FormSection n={7} title="Promotional Badges & Status" gap="3">
            <StatusFlagsSection />
          </FormSection>

          <FormSection n={8} title={`Cross-Sell & Recommended Accessories (${form.fbtSelectedIds.length} Tagged)`} gap="3">
            <FbtSection products={products} />
          </FormSection>

          <FormSection n={9} title="Services & Financial Options" gap="3">
            <OutletServicesSection outletsList={outletsList} />
            <BnplSection />
            <TrustBadgesSection />
          </FormSection>

          <FormSection n={10} title="Interactive Media & Immersive Features" gap="3">
            <ThreeSixtySection />
            <WebArSection />
            <DigitalPassportSection />
            <SourcingSection />
          </FormSection>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full py-3.5 bg-[var(--gold)] text-black font-bold uppercase tracking-widest text-[10px] rounded-2xl hover:bg-white hover:text-black transition-colors cursor-pointer mt-4 shadow-xl active:scale-95"
          >
            {form.editingProduct ? "Update Masterpiece Details" : "Publish Masterpiece to Catalog"}
          </button>
        </form>
      </div>
    </>
  );
}
