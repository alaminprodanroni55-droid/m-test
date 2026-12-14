"use client";

import type React from "react";
import { useState } from "react";

import { useProducts } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";

import type {
  SizeChartTemplate
} from "@/types/ecommerce";

export function useAdminSizeCharts() {

  const { addSizeChart, updateSizeChart, sizeCharts, deleteSizeChart, products } = useProducts();
  const { showToast, showConfirm } = useFeedback();

  // ----- Size charts -----
  const [editingChart, setEditingChart] = useState<SizeChartTemplate | null>(null);
  const [chartNameInput, setChartNameInput] = useState("");
  const [chartHeadersInput, setChartHeadersInput] = useState("Size, Chest, Waist, Length");
  const [chartInstructionsInput, setChartInstructionsInput] = useState("");
  const [chartRowsInput, setChartRowsInput] = useState<Record<string, string>[]>([
    { Size: "S", Chest: "34 in", Waist: "28 in", Length: "26 in" }
  ]);
  const [chartGuideImageInput, setChartGuideImageInput] = useState("");
  const [isUploadingChartImg, setIsUploadingChartImg] = useState(false);

  const handleEditChartClick = (chart: SizeChartTemplate) => {
    setEditingChart(chart);
    setChartNameInput(chart.name);
    setChartHeadersInput(chart.headers.join(", "));
    setChartRowsInput(chart.rows);
    setChartGuideImageInput(chart.guideImage || "");
    setChartInstructionsInput(chart.instructions || "");
  };

  const resetChartForm = () => {
    setEditingChart(null);
    setChartNameInput("");
    setChartHeadersInput("Size, Chest, Waist, Length");
    setChartInstructionsInput("");
    setChartRowsInput([{ Size: "S", Chest: "34 in", Waist: "28 in", Length: "26 in" }]);
    setChartGuideImageInput("");
  };

  // Headers entered as a comma list are expanded into per-row objects, so any
  // extra columns the user typed are dropped before persisting.
  const handleCreateSizeChart = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = chartNameInput.trim();
    if (!name || !chartHeadersInput.trim()) {
      showToast("Please provide size chart name and measurement headers.", "error");
      return;
    }

    const headersArray = chartHeadersInput.split(",").map(h => h.trim()).filter(Boolean);

    if (headersArray.length === 0) {
      showToast("Please enter at least one measurement column (e.g. Size).", "error");
      return;
    }

    const duplicate = sizeCharts.some(
      (c) => c.id !== editingChart?.id && c.name.trim().toLowerCase() === name.toLowerCase()
    );
    if (duplicate) {
      showToast(`A sizing template named "${name}" already exists.`, "error");
      return;
    }

    // Warn instead of silently dropping values when a column was renamed:
    // rows keyed by removed headers would lose those measurements on save.
    if (editingChart) {
      const previousHeaders = new Set(editingChart.headers.map(h => h.trim().toLowerCase()));
      const lostColumns = editingChart.headers.filter((h) => !headersArray.some((nh) => nh.trim().toLowerCase() === h.trim().toLowerCase()));
      const hadData = editingChart.rows.some((row) =>
        lostColumns.some((col) => (row[col] || "").toString().trim() !== "")
      );
      if (previousHeaders.size > 0 && lostColumns.length > 0 && hadData) {
        showToast(
          `Column${lostColumns.length > 1 ? "s" : ""} ${lostColumns.join(", ")} ha${lostColumns.length > 1 ? "ve" : "s"} filled values but ${lostColumns.length > 1 ? "were" : "was"} removed from the headers. Re-add ${lostColumns.length > 1 ? "them" : "it"} or the measurements will be dropped on save.`,
          "error"
        );
        return;
      }
    }

    const sanitizedRows = chartRowsInput.map((row) => {
      const cleanRow: Record<string, string> = {};
      headersArray.forEach((header) => {
        cleanRow[header] = row[header] !== undefined ? String(row[header]).trim() : "";
      });
      return cleanRow;
    });

    const payload = {
      name,
      headers: headersArray,
      rows: sanitizedRows,
      guideImage: chartGuideImageInput.trim() || undefined,
      instructions: chartInstructionsInput.trim() || undefined,
    };

    if (editingChart) {
      const ok = await updateSizeChart(editingChart.id, payload);
      if (!ok) {
        showToast("Failed to update the sizing template. Please try again.", "error");
        return;
      }
      showToast("Sizing template updated live in database!", "success");
    } else {
      const ok = await addSizeChart(payload);
      if (!ok) {
        showToast("Failed to create the sizing template. Please try again.", "error");
        return;
      }
      showToast("Sizing template created successfully!", "success");
    }

    resetChartForm();
  };

  // Deletion is permanent and products may still reference this template, so
  // confirm first and report how many linked products will fall back to the
  // category defaults.
  const handleDeleteSizeChart = (chart: SizeChartTemplate) => {
    const linkedProducts = products.filter((p) => p.sizeChartTemplateId === chart.id).length;
    const linkedNote = linkedProducts > 0
      ? ` ${linkedProducts} product${linkedProducts > 1 ? "s" : ""} currently use${linkedProducts > 1 ? "" : "s"} it and will fall back to the category default sizing guide.`
      : "";
    showConfirm({
      title: "Delete sizing template?",
      message: `"${chart.name}" will be permanently removed.${linkedNote} This cannot be undone.`,
      onConfirm: async () => {
        const ok = await deleteSizeChart(chart.id);
        showToast(
          ok ? "Sizing template removed." : "Failed to delete the sizing template. Please try again.",
          ok ? "info" : "error"
        );
        if (ok && editingChart?.id === chart.id) resetChartForm();
      },
    });
  };

  const handleAddChartRow = (headers: string[]) => {
    const newRow: Record<string, string> = {};
    headers.forEach(h => { newRow[h] = ""; });
    setChartRowsInput([...chartRowsInput, newRow]);
  };

  const handleChartGuideImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingChartImg(true);
    showToast("Uploading sizing guide diagram...", "info");
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const result = await res.json();
        setChartGuideImageInput(result.url);
        showToast("Sizing guide image uploaded successfully!", "success");
      } else {
        showToast("Failed to upload the sizing guide image. Please try again.", "error");
      }
    } catch {
      showToast("Upload error.", "error");
    } finally {
      setIsUploadingChartImg(false);
    }
  };

  return {
    editingChart,
    setEditingChart,
    chartNameInput,
    setChartNameInput,
    chartHeadersInput,
    setChartHeadersInput,
    chartInstructionsInput,
    setChartInstructionsInput,
    chartRowsInput,
    setChartRowsInput,
    chartGuideImageInput,
    setChartGuideImageInput,
    isUploadingChartImg,
    setIsUploadingChartImg,
    handleEditChartClick,
    resetChartForm,
    handleCreateSizeChart,
    handleDeleteSizeChart,
    handleAddChartRow,
    handleChartGuideImageUpload,
    addSizeChart,
    updateSizeChart,
    sizeCharts,
    deleteSizeChart,
    showToast,
  };
}
