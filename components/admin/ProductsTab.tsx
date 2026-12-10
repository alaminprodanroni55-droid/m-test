// components/admin/ProductsTab.tsx
// This client component renders the product catalog management table for the
// admin dashboard. It displays products in a searchable table with columns
// for SKU/ID, product title with thumbnail, category, price adjustment
// controls, and action buttons (edit and delete). The price adjustment
// feature allows admins to increment or decrement the base price by $10
// increments directly from the table without opening the edit modal.

"use client";

import React, { useState, useRef } from "react";
import { Minus, PackageSearch, Pencil, Plus, Search, Trash2, Download, Upload } from "lucide-react";
import type { ProductsTabProps } from "@/types/admin";
import type { Product } from "@/types/ecommerce";

import { confirmAction } from "@/lib/confirm";
import AdminEmptyState from "@/components/admin/AdminEmptyState";
export default function ProductsTab({
  filteredProducts = [],
  handleEditClick,
  productSearchQuery,
  resetForm,
  setIsAddModalOpen,
  setMtmAllowed,
  setProductSearchQuery,
  showToast,
  deleteProduct,
  updateProductPrice,
}: ProductsTabProps) {
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Export full product catalog with reviews and Q&As as downloadable JSON payload
  const handleExportAllProducts = async () => {
    showToast("Preparing catalog with reviews & Q&A...", "info");

    try {
      const response = await fetch("/api/admin/products/export");
      if (!response.ok) {
        showToast("Failed to fetch products for export.", "error");
        return;
      }

      const fullExportData = await response.json();
      if (!Array.isArray(fullExportData) || fullExportData.length === 0) {
        showToast("No products found to export.", "error");
        return;
      }

      const dataString = JSON.stringify(fullExportData, null, 2);
      const blob = new Blob([dataString], { type: "application/json" });
      const downloadUrl = URL.createObjectURL(blob);

      const anchor = document.createElement("a");
      anchor.href = downloadUrl;
      anchor.download = `maison-catalog-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(downloadUrl);

      showToast(`Successfully exported ${fullExportData.length} product(s) with reviews & Q&A!`, "success");
    } catch {
      showToast("Export process encountered a network error.", "error");
    }
  };

  // Upload and parse JSON payload into target database
  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".json")) {
      showToast("Please select a valid .json catalog backup file.", "error");
      return;
    }

    setIsImporting(true);
    showToast("Importing catalog records...", "info");

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const fileContent = event.target?.result as string;
        const parsedProducts = JSON.parse(fileContent);

        const response = await fetch("/api/admin/products/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsedProducts),
        });

        const result = await response.json();

        if (response.ok) {
          showToast(result.message || "Products imported successfully.", "success");
          setTimeout(() => {
            window.location.reload();
          }, 1500);
        } else {
          showToast(result.error || "Failed to import catalog items.", "error");
        }
      } catch (_err) {
        showToast("Invalid JSON structure or file is corrupted.", "error");
      } finally {
        setIsImporting(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };

    reader.readAsText(file);
  };

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm animate-fadein">
      {/* Header with Title and Batch Action Buttons */}
      <div className="p-6 border-b border-[var(--border)] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="font-serif text-lg text-[var(--text)] font-normal">Active Products Catalog</h3>
          <p className="text-xs text-[var(--muted)] mt-1">Export your full catalog or import products from another domain.</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Export Catalog Action */}
          <button
            type="button"
            onClick={handleExportAllProducts}
            className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[var(--text)] hover:text-[var(--gold)] border border-[var(--border)] hover:border-[var(--gold)] bg-[var(--bg)] font-bold px-3 py-2 rounded-lg transition-all active:scale-95 cursor-pointer"
            title="Download full catalog as JSON"
          >
            <Download size={12} /> Export All Products
          </button>

          {/* Import Catalog Action */}
          <button
            type="button"
            disabled={isImporting}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[var(--text)] hover:text-[var(--gold)] border border-[var(--border)] hover:border-[var(--gold)] bg-[var(--bg)] font-bold px-3 py-2 rounded-lg transition-all active:scale-95 cursor-pointer disabled:opacity-50"
            title="Upload products JSON from another store"
          >
            <Upload size={12} /> {isImporting ? "Importing..." : "Import Products"}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFileChange}
            className="hidden"
          />

          {/* Create Product Action */}
          <button 
            type="button"
            onClick={() => {
              resetForm();
              setIsAddModalOpen(true);
              setMtmAllowed(false);
            }}
            className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-black bg-[var(--gold)] hover:bg-white font-bold px-4 py-2 rounded-lg transition-transform active:scale-95 cursor-pointer"
          >
            <Plus size={12} /> Add Product
          </button>
        </div>
      </div>

      {/* Search bar with live filtering */}
      <div className="p-4 bg-[var(--bg)]/30 border-b border-[var(--border)]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-md">
          <input
            type="text"
            placeholder="Search by Title, SKU, ID, or Category..."
            value={productSearchQuery}
            onChange={(e) => setProductSearchQuery(e.target.value)}
            className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-3 py-2 pl-9 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-light"
          />
          <Search size={13} className="absolute left-3 top-3 text-[var(--muted)]" />
        </div>
        <span className="text-[10px] text-[var(--muted)] uppercase tracking-wider font-semibold select-none">
          {filteredProducts?.length || 0} products listed
        </span>
      </div>
      
      {/* Product table with price adjustment and action controls */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] text-[var(--gold)] uppercase tracking-widest font-semibold bg-[var(--bg)]/30">
              <th className="py-4 px-6">SKU / ID</th>
              <th className="py-4 px-6">Product Title</th>
              <th className="py-4 px-6">Category</th>
              <th className="py-4 px-6 text-center">Atelier Price Adjustment</th>
              <th className="py-4 px-6 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]/60 font-light">
            {filteredProducts?.length ? (
              filteredProducts.map((p: Product) => (
              <tr key={p.id} className="hover:bg-[var(--bg)]/10 transition-colors">
                <td className="py-4 px-6 font-mono text-[var(--gold)]">{p.sku || `#00${p.id}`}</td>
                <td className="py-4 px-6">
                  <div className="flex items-center gap-3">
                    <div className="relative w-9 h-11 rounded overflow-hidden border border-[var(--border)] bg-[var(--bg)] shrink-0 shadow-sm select-none">
                      <img loading="lazy" decoding="async" src={p.image} alt={p.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="font-serif font-medium text-sm text-[var(--text)] leading-tight">{p.title}</span>
                      <span className="text-[9px] text-[var(--gold)] font-mono uppercase mt-1 tracking-wider">Base Price: ${p.price}</span>
                    </div>
                  </div>
                </td>
                <td className="py-4 px-6 text-[var(--muted)] uppercase tracking-wider text-[10px] font-bold">{p.category}</td>
                <td className="py-4 px-6">
                  <div className="flex items-center justify-center gap-3">
                    <button 
                      type="button"
                      onClick={() => updateProductPrice(p.id, -10)}
                      className="w-7 h-7 border border-[var(--border)] text-[var(--muted)] hover:border-[var(--gold)] hover:text-[var(--gold)] rounded-lg flex items-center justify-center transition-colors active:scale-90 cursor-pointer"
                    >
                      <Minus size={11} />
                    </button>
                    <span className="font-serif text-sm font-semibold text-[var(--text)] min-w-[50px] text-center">${p.price}</span>
                    <button 
                      type="button"
                      onClick={() => updateProductPrice(p.id, 10)}
                      className="w-7 h-7 border border-[var(--border)] text-[var(--muted)] hover:border-[var(--gold)] hover:text-[var(--gold)] rounded-lg flex items-center justify-center transition-colors active:scale-90 cursor-pointer"
                    >
                      <Plus size={11} />
                    </button>
                  </div>
                </td>
                <td className="py-4 px-6 text-right flex items-center justify-end gap-2">
                  <button 
                    type="button"
                    onClick={() => handleEditClick(p)}
                    className="p-2 border border-[var(--gold)]/20 text-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-lg transition-colors active:scale-90 cursor-pointer"
                    title="Edit Product"
                  >
                    <Pencil size={13} />
                  </button>
                  <button 
                    type="button"
                    onClick={() => {
                      if (confirmAction("Are you sure you want to permanently remove this masterpiece?")) {
                        deleteProduct(p.id);
                        showToast("Product removed from catalog.", "info");
                      }
                    }}
                    className="p-2 border border-red-500/10 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors active:scale-90 cursor-pointer"
                    title="Delete Product"
                  >
                    <Trash2 size={13} />
                  </button>
                </td>
              </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5}>
                  <AdminEmptyState
                    icon={PackageSearch}
                    title={productSearchQuery ? "No products match your search" : "Your catalog is empty"}
                    description={
                      productSearchQuery
                        ? `No master products found for "${productSearchQuery}". Try a different keyword or clear the search.`
                        : "Add your first masterpiece to the catalog and it will appear here with full price and inventory controls."
                    }
                    actionLabel={productSearchQuery ? "Clear Search" : "Add New Product"}
                    onAction={() => {
                      if (productSearchQuery) {
                        setProductSearchQuery("");
                      } else {
                        resetForm();
                        setIsAddModalOpen(true);
                      }
                    }}
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
