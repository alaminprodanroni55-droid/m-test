"use client";

import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";

export function useAdminLayoutBuilder() {

  const { showToast, showConfirm } = useFeedback();

  // ----- Layout builder -----
  const [homeSections, setHomeSections] = useState<{ id: string; label: string; enabled: boolean }[]>([]);
  const [isSavingLayout, setIsSavingLayout] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  useEffect(() => {
    fetch("/api/admin/homepage-sections")
      .then(res => res.json())
      .then(data => setHomeSections(data))
      .catch(() => {});
  }, []);

  // Swaps the section at `index` with its neighbour in the given direction.
  // Out-of-bounds moves are silently ignored.
  const moveSection = (index: number, direction: "up" | "down") => {
    const newSections = [...homeSections];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newSections.length) return;
    const temp = newSections[index];
    newSections[index] = newSections[targetIndex];
    newSections[targetIndex] = temp;
    setHomeSections(newSections);
  };

  const toggleSectionVisibility = (id: string) => {
    setHomeSections(homeSections.map(sec => sec.id === id ? { ...sec, enabled: !sec.enabled } : sec));
  };

  const saveHomepageLayout = async () => {
    setIsSavingLayout(true);
    try {
      const res = await fetch("/api/admin/homepage-sections", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(homeSections),
      });
      if (res.ok) {
        showToast("Homepage layout sequence updated live!", "success");
      }
    } catch {} finally {
      setIsSavingLayout(false);
    }
  };

  // Restores the default demo dataset. Reloads the page on success so the
  // whole dashboard reflects the seeded content.
  const handleImportDemoContent = () => {
    showConfirm({
      title: "Import Demo Content",
      message: "WARNING: This will restore the default demo data. Are you sure?",
      onConfirm: async () => {
        setIsImporting(true);
        try {
          const res = await fetch("/api/admin/seed", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ confirm: true }),
          });
          const data = await res.json().catch(() => null);

          if (res.ok) {
            showToast(data?.message || "Demo content successfully seeded.", "success");
            setTimeout(() => {
              window.location.reload();
            }, 1500);
          } else {
            showToast(data?.error || data?.message || "Failed to seed demo content.", "error");
          }
        } catch {
          showToast("Network connection error while communicating with seed endpoint.", "error");
        } finally {
          setIsImporting(false);
        }
      },
    });
  };

  return {
    homeSections,
    setHomeSections,
    isSavingLayout,
    setIsSavingLayout,
    isImporting,
    setIsImporting,
    moveSection,
    toggleSectionVisibility,
    saveHomepageLayout,
    handleImportDemoContent,
    showToast,
    showConfirm,
  };
}
