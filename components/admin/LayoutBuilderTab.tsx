// components/admin/LayoutBuilderTab.tsx
// This client component provides a drag-and-drop interface for reordering and
// toggling visibility of homepage sections. It supports both mouse drag (desktop)
// and touch drag (mobile) interactions, with haptic feedback on supported devices.
// The component includes bulk actions to show/hide all sections and a reset to
// default layout functionality. The layout order and visibility are persisted
// via the parent component's state and API integration.

"use client";

/** Homepage Section Sequence and Layout Builder */
import React, { useState, useRef } from "react";
import { GripVertical, Eye, EyeOff, ArrowUp, ArrowDown, RotateCcw, Layers, Sparkles } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";
import type { HomepageSection } from "@/lib/constants";
import { DEFAULT_HOMEPAGE_SECTIONS } from "@/lib/constants";

interface LayoutBuilderTabProps {
  homeSections: HomepageSection[];
  isLayoutDirty: boolean;
  isSavingLayout: boolean;
  moveSection: (index: number, direction: "up" | "down") => void;
  saveHomepageLayout: () => void;
  toggleSectionVisibility: (id: string) => void;
  setHomeSections?: React.Dispatch<React.SetStateAction<HomepageSection[]>>;
}

export default function LayoutBuilderTab({
  homeSections,
  isLayoutDirty,
  isSavingLayout,
  moveSection,
  saveHomepageLayout,
  toggleSectionVisibility,
  setHomeSections,
}: LayoutBuilderTabProps) {
  const { showToast, showConfirm } = useFeedback();
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const touchStartIdxRef = useRef<number | null>(null);

  // Provides subtle haptic feedback on supported mobile devices.
  const triggerHaptic = () => {
  if (typeof window !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(15);
    } catch (e) {
      console.warn("[LayoutBuilderTab] Vibration API not permitted:", e);
    }
  }
};

  // Handles the start of a drag operation via mouse (desktop).
  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, index: number) => {
    setDraggedIdx(index);
    triggerHaptic();
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(index));
  };

  // Allows dropping by preventing the default behavior during drag-over.
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>, _index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  // Handles the drop event for mouse drag, reordering the sections.
  const handleDrop = (e: React.DragEvent<HTMLDivElement>, dropIndex: number) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === dropIndex || !setHomeSections) return;

    const updated = [...homeSections];
    const [movedItem] = updated.splice(draggedIdx, 1);
    updated.splice(dropIndex, 0, movedItem);

    setHomeSections(updated);
    setDraggedIdx(null);
    triggerHaptic();
    showToast(`Moved "${movedItem.label}" to position #${dropIndex + 1}`, "info");
  };

  const handleDragEnd = () => {
    setDraggedIdx(null);
  };

  // Handles the start of a touch drag (mobile).
  const handleTouchStart = (index: number) => {
    touchStartIdxRef.current = index;
    setDraggedIdx(index);
    triggerHaptic();
  };

  // Handles the touch move event for mobile drag-and-drop.
  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartIdxRef.current === null || !setHomeSections) return;

    const touch = e.touches[0];
    const targetElement = document.elementFromPoint(touch.clientX, touch.clientY);
    const itemCard = targetElement?.closest("[data-section-index]") as HTMLElement | null;

    if (itemCard) {
      const targetIndex = Number(itemCard.getAttribute("data-section-index"));
      if (!isNaN(targetIndex) && targetIndex !== touchStartIdxRef.current) {
        const updated = [...homeSections];
        const [movedItem] = updated.splice(touchStartIdxRef.current, 1);
        updated.splice(targetIndex, 0, movedItem);

        setHomeSections(updated);
        touchStartIdxRef.current = targetIndex;
        setDraggedIdx(targetIndex);
        triggerHaptic();
      }
    }
  };

  const handleTouchEnd = () => {
    if (touchStartIdxRef.current !== null && homeSections[touchStartIdxRef.current]) {
      const movedItem = homeSections[touchStartIdxRef.current];
      showToast(`Moved "${movedItem.label}" to position #${touchStartIdxRef.current + 1}`, "info");
    }
    touchStartIdxRef.current = null;
    setDraggedIdx(null);
  };

  // Bulk action: enable all sections.
  const handleShowAll = () => {
    if (!setHomeSections) return;
    setHomeSections(homeSections.map((s) => ({ ...s, enabled: true })));
    triggerHaptic();
    showToast("All homepage sections enabled.", "success");
  };

  // Bulk action: disable all sections.
  const handleHideAll = () => {
    if (!setHomeSections) return;
    setHomeSections(homeSections.map((s) => ({ ...s, enabled: false })));
    triggerHaptic();
    showToast("All homepage sections hidden.", "info");
  };

  // Resets the layout to the default section order.
  const handleResetDefault = () => {
    showConfirm({
      title: "Reset Homepage Layout",
      message: "Are you sure you want to reset the homepage layout to default sequence?",
      onConfirm: () => {
        if (setHomeSections) setHomeSections(DEFAULT_HOMEPAGE_SECTIONS);
        triggerHaptic();
        showToast("Homepage layout reset to default.", "info");
      },
    });
  };

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-4 sm:p-6 md:p-8 shadow-sm text-left animate-fadein font-sans select-none space-y-6">
      {/* Header with title and action buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)]/40 pb-5">
        <div>
          <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5 flex items-center gap-1.5">
            <Sparkles size={11} className="text-[var(--gold)] animate-pulse" />
            10/10 Touch &amp; Mouse Drag Layout Builder
          </span>
          <h3 className="font-serif text-lg text-[var(--text)] font-semibold flex items-center gap-2">
            <Layers size={18} className="text-[var(--gold)]" />
            Homepage Section Sequence &amp; Visibility
          </h3>
          <p className="text-xs text-[var(--muted)] font-light mt-1">
            Customize the order and visibility of homepage sections using mouse drag,
            touch drag on mobile, or the arrow buttons.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isLayoutDirty && (
            <span className="text-[10px] uppercase tracking-widest text-amber-600 font-bold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse" />
              Unsaved Changes
            </span>
          )}
          <button
            type="button"
            onClick={handleResetDefault}
            className="px-3.5 py-2 border border-[var(--border)] hover:border-red-500 text-[var(--text)] hover:text-red-500 text-[9px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer active:scale-95"
          >
            <RotateCcw size={11} className="inline mr-1" /> Reset Default
          </button>

          <button
            type="button"
            onClick={saveHomepageLayout}
            disabled={isSavingLayout}
            className="px-6 py-2.5 bg-[var(--gold)] text-black hover:bg-black hover:text-[var(--gold)] text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 border border-transparent hover:border-[var(--gold)] active:scale-95"
          >
            {isSavingLayout ? "Saving Layout..." : "Save Layout Sequence"}
          </button>
        </div>
      </div>

      {/* Quick bulk action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--bg)]/40 p-3.5 rounded-2xl border border-[var(--border)]/40 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-[9px] uppercase tracking-wider font-bold text-[var(--gold)]">
            Quick Bulk Actions:
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShowAll}
            className="px-3 py-1 bg-green-500/10 hover:bg-green-500/20 text-green-600 text-[8.5px] font-bold uppercase tracking-wider rounded-lg border border-green-500/20 transition-all cursor-pointer active:scale-95"
          >
            <Eye size={10} className="inline mr-1" /> Show All ({homeSections.length})
          </button>
          <button
            type="button"
            onClick={handleHideAll}
            className="px-3 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-500 text-[8.5px] font-bold uppercase tracking-wider rounded-lg border border-red-500/20 transition-all cursor-pointer active:scale-95"
          >
            <EyeOff size={10} className="inline mr-1" /> Hide All
          </button>
        </div>
      </div>

      {/* List of sections with drag-and-drop and visibility controls */}
      <div className="space-y-2.5">
        {homeSections.map((sec, idx) => {
          const isBeingDragged = draggedIdx === idx;

          return (
            <div
              key={sec.id}
              data-section-index={idx}
              draggable
              onDragStart={(e) => handleDragStart(e, idx)}
              onDragOver={(e) => handleDragOver(e, idx)}
              onDrop={(e) => handleDrop(e, idx)}
              onDragEnd={handleDragEnd}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              className={`p-3.5 border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all duration-200 ${
                isBeingDragged
                  ? "border-[var(--gold)] bg-[var(--gold)]/15 scale-[1.01] shadow-2xl z-20"
                  : sec.enabled
                  ? "border-[var(--border)] bg-[var(--bg)]/40 hover:border-[var(--gold)]/40"
                  : "border-red-500/20 bg-red-500/5 opacity-60"
              }`}
            >
              {/* Left section: drag handle, index, and section label */}
              <div className="flex items-center gap-3 min-w-0 w-full sm:w-auto">
                {/* Drag grip handle */}
                <div
                  onTouchStart={() => handleTouchStart(idx)}
                  className="cursor-grab active:cursor-grabbing p-1 text-[var(--muted)] hover:text-[var(--gold)] transition-colors shrink-0 touch-none"
                  title="Drag to reorder"
                >
                  <GripVertical size={16} />
                </div>

                {/* Section index badge */}
                <span className="w-6 h-6 rounded-full bg-[var(--gold)]/10 text-[var(--gold)] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>

                {/* Section label */}
                <span className="font-serif text-xs md:text-sm font-semibold text-[var(--text)] leading-snug break-words">
                  {sec.label}
                </span>
              </div>

              {/* Right section: visibility toggle and reorder arrows */}
              <div className="flex items-center justify-end gap-2 shrink-0 w-full sm:w-auto border-t sm:border-t-0 border-[var(--border)]/30 pt-2 sm:pt-0">
                {/* Toggle visibility button */}
                <button
                  type="button"
                  onClick={() => {
                    toggleSectionVisibility(sec.id);
                    triggerHaptic();
                  }}
                  className={`px-3 py-1.5 rounded-xl text-[8.5px] font-bold uppercase tracking-widest border transition-all cursor-pointer flex items-center gap-1 active:scale-95 ${
                    sec.enabled
                      ? "bg-green-500/10 text-green-600 border-green-500/30 hover:bg-green-500/20"
                      : "bg-red-500/10 text-red-500 border-red-500/30 hover:bg-red-500/20"
                  }`}
                >
                  {sec.enabled ? <Eye size={10} /> : <EyeOff size={10} />}
                  <span>{sec.enabled ? "Visible" : "Hidden"}</span>
                </button>

                {/* Move up button */}
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => {
                    moveSection(idx, "up");
                    triggerHaptic();
                  }}
                  className="w-8 h-8 rounded-xl border border-[var(--border)] text-[var(--text)] hover:border-[var(--gold)] hover:text-[var(--gold)] disabled:opacity-20 flex items-center justify-center cursor-pointer transition-colors active:scale-95"
                  title="Move Up"
                >
                  <ArrowUp size={13} />
                </button>

                {/* Move down button */}
                <button
                  type="button"
                  disabled={idx === homeSections.length - 1}
                  onClick={() => {
                    moveSection(idx, "down");
                    triggerHaptic();
                  }}
                  className="w-8 h-8 rounded-xl border border-[var(--border)] text-[var(--text)] hover:border-[var(--gold)] hover:text-[var(--gold)] disabled:opacity-20 flex items-center justify-center cursor-pointer transition-colors active:scale-95"
                  title="Move Down"
                >
                  <ArrowDown size={13} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
