"use client";

import { useEffect, useRef, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";
import { sanitizeHomepageLayout } from "@/lib/homepage-layout";

export function useAdminLayoutBuilder() {

  const { showToast, showConfirm } = useFeedback();

  // ----- Layout builder -----
  const [homeSections, setHomeSections] = useState<{ id: string; label: string; enabled: boolean }[]>([]);
  const [isSavingLayout, setIsSavingLayout] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const savedSnapshotRef = useRef<string>("");
  // null = status unknown (probe still running or failed); false = the API
  // reported reseeding is disabled (e.g. production without ALLOW_DEMO_RESEED).
  const [seedEnabled, setSeedEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadLayout = async () => {
      try {
        const res = await fetch("/api/admin/homepage-sections");
        const data = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok || !Array.isArray(data)) {
          showToast(data?.error || "Failed to load the homepage layout.", "error");
          return;
        }
        const merged = sanitizeHomepageLayout(data);
        setHomeSections(merged);
        savedSnapshotRef.current = JSON.stringify(merged);
      } catch {
        if (!cancelled) {
          showToast("Network connection error while loading the homepage layout.", "error");
        }
      }
    };

    void loadLayout();

    fetch("/api/admin/seed")
      .then(res => res.json())
      .then(data => { if (!cancelled) setSeedEnabled(Boolean(data?.enabled)); })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [showToast]);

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

  const persistLayout = async () => {
    setIsSavingLayout(true);
    try {
      const res = await fetch("/api/admin/homepage-sections", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(homeSections),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        if (Array.isArray(data)) {
          const merged = sanitizeHomepageLayout(data);
          setHomeSections(merged);
          savedSnapshotRef.current = JSON.stringify(merged);
        }
        showToast("Homepage layout sequence updated live!", "success");
      } else {
        showToast(data?.error || data?.message || "Failed to update the homepage layout.", "error");
      }
    } catch {
      showToast("Network connection error while updating the homepage layout.", "error");
    } finally {
      setIsSavingLayout(false);
    }
  };

  const saveHomepageLayout = async () => {
    if (!homeSections.some((sec) => sec.enabled)) {
      showConfirm({
        title: "Hide every homepage section?",
        message: "All sections are currently disabled. Saving now will render a completely blank homepage for visitors. Continue?",
        onConfirm: () => {
          void persistLayout();
        },
      });
      return;
    }
    await persistLayout();
  };

  const isLayoutDirty =
    homeSections.length > 0 && savedSnapshotRef.current !== JSON.stringify(homeSections);

  // Restores the default demo dataset. Reloads the page on success so the
  // whole dashboard reflects the seeded content.
  const handleImportDemoContent = () => {
    showConfirm({
      title: "Import Demo Content",
      message:
        "WARNING — this permanently DELETES your current catalog before importing the demo dataset:\n\n" +
        "• All products (including their translations)\n" +
        "• All blog posts (including their translations)\n" +
        "• All size charts, store outlets and shipping zones\n" +
        "• All product reviews, Q&A threads and waitlist entries\n\n" +
        "Orders, customers and admin settings (pages, translations, UI strings) are kept. This action cannot be undone. Continue?",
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
    isLayoutDirty,
    isSavingLayout,
    setIsSavingLayout,
    isImporting,
    setIsImporting,
    moveSection,
    toggleSectionVisibility,
    saveHomepageLayout,
    handleImportDemoContent,
    seedEnabled,
    showToast,
    showConfirm,
  };
}
