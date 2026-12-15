// app/admin/AdminDashboardClient.tsx
//
// Central admin dashboard shell. Keeps cross-tab state (orders, patrons,
// outlets, product workspace, zones/coupons, layout builder) and composes
// the per-tab panels that own their own data hooks. Tab routing is driven
// by the `?tab=` query param so views are linkable and survive a refresh.

"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useProducts } from "@/context/ProductsContext";
import { useProductFormStore } from "@/stores/useProductFormStore";

import type { DashboardProps } from "@/components/admin/dashboard/dashboardTypes";

import { useAdminOrders } from "@/hooks/admin/useAdminOrders";
import { useAdminPatrons } from "@/hooks/admin/useAdminPatrons";
import { useAdminOutlets } from "@/hooks/admin/useAdminOutlets";
import { useAdminProductWorkspace } from "@/hooks/admin/useAdminProductWorkspace";
import { useAdminSizeCharts } from "@/hooks/admin/useAdminSizeCharts";
import { useAdminZonesCoupons } from "@/hooks/admin/useAdminZonesCoupons";
import { useAdminLayoutBuilder } from "@/hooks/admin/useAdminLayoutBuilder";

import type { TabType } from "@/components/admin/dashboard/dashboardTypes";

import {
  OverviewTab,
  ProductsTab,
  OrdersTab,
  WalletsTab,
  AnalyticsConfigTab,
  NavConfigTab,
  PagesTab,
  UiStringsTab,
  WaitlistTab,
  OrderInvoiceModal,
  ProductFormModal,
  PatronDetailModal,
} from "@/components/admin/dashboard/tabRegistry";
import {
  StoreConfigPanels,
  InquiriesPanel,
  QaPanel,
  ReviewsPanel,
  BlogPanel,
  GatewaysPanel,
  StatsConfigPanel,
  HeroSliderPanel,
  FaqPanel,
  PressLogosPanel,
  TestimonialsPanel,
  LookbookPanel,
  UgcPanel,
  SizeChartsPanel,
  ShippingPanel,
  CouponsPanel,
  OutletsPanel,
  LayoutBuilderPanel,
} from "@/components/admin/dashboard/allPanels";

export default function AdminDashboardClient({ initialOrders, initialPatrons }: DashboardProps) {
  const _router = useRouter();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab");
  // The central Content Translations tab was retired (translations are edited
  // inline in each manager now); stale bookmarks fall back to the overview.
  const tabParam = (rawTab && rawTab !== "translations" ? rawTab : null) as TabType | null;

  const { storeSettings } = useProducts();
  
  const productForm = useProductFormStore();

  const [activeTab, setActiveTab] = useState<TabType>(tabParam || "overview");

  // Keep local tab state in sync with the URL so browser back/forward works.
  useEffect(() => {
    if (tabParam && tabParam !== activeTab) {
      setActiveTab(tabParam);
    }
  }, [tabParam, activeTab]);

  const {
    orders,
    setOrders,
    selectedOrderDetails,
    setSelectedOrderDetails,
    activeOrders,
    progressOrderStatus,
    deleteOrder,
    products,
    showToast,
  } = useAdminOrders({ initialOrders });

  const {
    patrons,
    patronSearchQuery,
    setPatronSearchQuery,
    selectedPatron,
    setSelectedPatron,
    filteredPatrons,
    handleCustomWalletAdjust,
    togglePatronStatus,
    deletePatron,
  } = useAdminPatrons({ initialPatrons });

  const outletsApi = useAdminOutlets();

  const {
    isAddModalOpen,
    setIsAddModalOpen,
    productSearchQuery,
    setProductSearchQuery,
    existingCategories,
    handleEditClick,
    handleAddNewProductClick,
    handleCreateProduct,
    filteredProducts,
    lowStockItems,
    deleteProduct,
    updateProductPrice,
  } = useAdminProductWorkspace({ productForm, outletsList: outletsApi.outletsList });

  const sizeChartsApi = useAdminSizeCharts();
  const zonesApi = useAdminZonesCoupons();
  const layoutApi = useAdminLayoutBuilder();

  return (
    <div className="flex flex-col gap-10 text-left font-sans">
      <StoreConfigPanels activeTab={activeTab} coupons={zonesApi.coupons} />

      {activeTab === "overview" && (
        <OverviewTab
          activeOrders={activeOrders}
          handleEditClick={handleEditClick}
          handleImportDemoContent={layoutApi.handleImportDemoContent}
          isImporting={layoutApi.isImporting}
          seedEnabled={layoutApi.seedEnabled}
          lowStockItems={lowStockItems}
          patrons={patrons}
          products={products}
          orders={orders}
          setSelectedOrderDetails={setSelectedOrderDetails}
        />
      )}
      
      {activeTab === "waitlist" && (
        <WaitlistTab products={products} />
      )}

      {activeTab === "products" && (
        <ProductsTab
          filteredProducts={filteredProducts}
          handleEditClick={handleEditClick}
          productSearchQuery={productSearchQuery}
          resetForm={handleAddNewProductClick}
          setIsAddModalOpen={setIsAddModalOpen}
          setMtmAllowed={(val) => productForm.setField("mtmAllowed", val)}
          setProductSearchQuery={setProductSearchQuery}
          showToast={showToast}
          deleteProduct={deleteProduct}
          updateProductPrice={updateProductPrice}
        />
      )}

      {activeTab === "orders" && (
        <OrdersTab
          deleteOrder={deleteOrder}
          getStatusColor={(status) => {
            if (status === "Delivered") return "text-green-600 bg-green-500/10 border-green-500/20";
            if (status === "Shipped") return "text-blue-500 bg-blue-500/10 border-blue-500/20";
            if (status === "Processing") return "text-amber-500 bg-amber-500/10 border-amber-500/20";
            return "text-[var(--gold)] bg-[var(--gold)]/10 border-[var(--gold)]/20";
          }}
          orders={orders}
          progressOrderStatus={progressOrderStatus}
          setSelectedOrderDetails={setSelectedOrderDetails}
          setOrders={setOrders}
        />
      )}

      {selectedOrderDetails && (
        <OrderInvoiceModal
          selectedOrderDetails={selectedOrderDetails}
          setSelectedOrderDetails={setSelectedOrderDetails}
          products={products}
          shippingZones={zonesApi.shippingZones}
          storeSettings={storeSettings}
          setOrders={setOrders}
          showToast={showToast}
        />
      )}

      {activeTab === "wallets" && (
        <WalletsTab
          deletePatron={deletePatron}
          filteredPatrons={filteredPatrons}
          handleCustomWalletAdjust={handleCustomWalletAdjust}
          patronSearchQuery={patronSearchQuery}
          patrons={patrons}
          setPatronSearchQuery={setPatronSearchQuery}
          setSelectedPatron={setSelectedPatron}
          togglePatronStatus={togglePatronStatus}
        />
      )}

      {activeTab === "analytics_config" && (
        <AnalyticsConfigTab />
      )}

      {activeTab === "sizecharts" && <SizeChartsPanel api={sizeChartsApi} />}
      {activeTab === "shipping" && <ShippingPanel api={zonesApi} />}
      {activeTab === "coupons" && <CouponsPanel api={zonesApi} />}
      {activeTab === "outlets" && <OutletsPanel api={outletsApi} />}
      {activeTab === "layout_builder" && <LayoutBuilderPanel api={layoutApi} />}

      <InquiriesPanel active={activeTab === "inquiries"} patrons={patrons} />
      <QaPanel active={activeTab === "qa"} />
      <ReviewsPanel active={activeTab === "reviews"} />
      <BlogPanel active={activeTab === "blog"} />
      <GatewaysPanel active={activeTab === "gateways"} />
      <StatsConfigPanel active={activeTab === "stats_config"} />
      <HeroSliderPanel active={activeTab === "heroslider"} />
      <FaqPanel active={activeTab === "faq"} />
      <PressLogosPanel active={activeTab === "presslogos"} />
      <TestimonialsPanel active={activeTab === "testimonials"} />
      <LookbookPanel active={activeTab === "lookbook"} />
      <UgcPanel active={activeTab === "ugc"} />

      {activeTab === "nav_config" && <NavConfigTab />}

      {activeTab === "pages" && <PagesTab />}

      {activeTab === "ui_strings" && <UiStringsTab />}

      <ProductFormModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSaveSuccess={handleCreateProduct}
        existingCategories={existingCategories}
        sizeCharts={sizeChartsApi.sizeCharts}
        outletsList={outletsApi.outletsList}
        products={products}
      />

      {selectedPatron && (
        <PatronDetailModal
          selectedPatron={selectedPatron}
          setSelectedPatron={setSelectedPatron}
        />
      )}
    </div>
  );
}
