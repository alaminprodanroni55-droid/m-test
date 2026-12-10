"use client";

import type React from "react";
import { useState } from "react";

import { useProducts } from "@/context/ProductsContext";
import { useFeedback } from "@/context/FeedbackContext";

import type {
  SizeChartTemplate
} from "@/types/ecommerce";

export function useAdminSizeCharts() {

  const { addSizeChart, updateSizeChart, sizeCharts, deleteSizeChart } = useProducts();
  const { showToast } = useFeedback();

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
  const handleCreateSizeChart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chartNameInput.trim() || !chartHeadersInput.trim()) {
      showToast("Please provide size chart name and measurement headers.", "error");
      return;
    }

    const headersArray = chartHeadersInput.split(",").map(h => h.trim()).filter(Boolean);

    if (headersArray.length === 0) {
      showToast("Please enter at least one measurement column (e.g. Size).", "error");
      return;
    }

    const sanitizedRows = chartRowsInput.map((row) => {
      const cleanRow: Record<string, string> = {};
      headersArray.forEach((header) => {
        cleanRow[header] = row[header] !== undefined ? String(row[header]).trim() : "";
      });
      return cleanRow;
    });

    const payload = {
      name: chartNameInput.trim(),
      headers: headersArray,
      rows: sanitizedRows,
      guideImage: chartGuideImageInput.trim() || undefined,
      instructions: chartInstructionsInput.trim() || undefined,
    };

    if (editingChart) {
      updateSizeChart(editingChart.id, payload);
      showToast("Sizing template updated live in database!", "success");
    } else {
      addSizeChart(payload);
      showToast("Sizing template created successfully!", "success");
    }

    resetChartForm();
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
    handleAddChartRow,
    handleChartGuideImageUpload,
    addSizeChart,
    updateSizeChart,
    sizeCharts,
    deleteSizeChart,
    showToast,
  };
}
