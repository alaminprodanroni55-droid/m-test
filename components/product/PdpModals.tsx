"use client";

// Modals and heavy sub-features are lazy-loaded to keep the initial PDP
// bundle small — they only fetch their chunk when actually opened.
import dynamic from "next/dynamic";
import type { Dispatch, SetStateAction } from "react";
import { useFeedback } from "@/context/FeedbackContext";
import type { Product, SizeChartTemplate, StoreOutlet, StoreSettings, Variant } from "@/types/ecommerce";

const ProductSizingModal = dynamic(
  () => import("@/components/product/ProductSizingModal").then((m) => m.ProductSizingModal),
  { ssr: false }
);

const ProductConsultationModal = dynamic(
  () => import("@/components/product/ProductConsultationModal").then((m) => m.ProductConsultationModal),
  { ssr: false }
);

const ProductShareModal = dynamic(
  () => import("@/components/product/ProductShareModal").then((m) => m.ProductShareModal),
  { ssr: false }
);

const ProductStoreStockModal = dynamic(
  () => import("@/components/product/ProductStoreStockModal").then((m) => m.ProductStoreStockModal),
  { ssr: false }
);

const ProductWaitlistModal = dynamic(
  () => import("@/components/product/ProductWaitlistModal").then((m) => m.ProductWaitlistModal),
  { ssr: false }
);

const ProductArModal = dynamic(
  () => import("@/components/product/ProductArModal").then((m) => m.ProductArModal),
  { ssr: false }
);

const ProductBnplModal = dynamic(
  () => import("@/components/product/ProductBnplModal").then((m) => m.ProductBnplModal),
  { ssr: false }
);

const Product360Viewer = dynamic(() => import("@/components/Product360Viewer").then((m) => m.Product360Viewer), { ssr: false });
const AtelierAICurator = dynamic(() => import("@/components/AtelierAICurator").then((m) => m.AtelierAICurator), { ssr: false });

interface PdpModalsProps {
  product: Product;
  allProducts: Product[];
  sizeCharts: SizeChartTemplate[];
  activeVariant: Variant;
  selectedSize: string;
  currency: string;
  storeName: string;
  storeSettings: StoreSettings | null;
  outlets: StoreOutlet[];
  finalPriceWithAddons: number;
  showStickyBar: boolean;
  sizeChartOpen: boolean;
  consultationOpen: boolean;
  shareModalOpen: boolean;
  storeCheckOpen: boolean;
  bnplModalOpen: boolean;
  waitlistOpen: boolean;
  arModalOpen: boolean;
  is360Open: boolean;
  activeBnplTab: "klarna" | "afterpay" | "emi";
  setSizeChartOpen: Dispatch<SetStateAction<boolean>>;
  setConsultationOpen: Dispatch<SetStateAction<boolean>>;
  setShareModalOpen: Dispatch<SetStateAction<boolean>>;
  setStoreCheckOpen: Dispatch<SetStateAction<boolean>>;
  setBnplModalOpen: Dispatch<SetStateAction<boolean>>;
  setActiveBnplTab: Dispatch<SetStateAction<"klarna" | "afterpay" | "emi">>;
  setWaitlistOpen: Dispatch<SetStateAction<boolean>>;
  setArModalOpen: Dispatch<SetStateAction<boolean>>;
  setIs360Open: Dispatch<SetStateAction<boolean>>;
  setSelectedSize: Dispatch<SetStateAction<string>>;
}

export function PdpModals({ product, allProducts, sizeCharts, activeVariant, selectedSize, currency, storeName, storeSettings, outlets, finalPriceWithAddons, showStickyBar, sizeChartOpen, consultationOpen, shareModalOpen, storeCheckOpen, bnplModalOpen, waitlistOpen, arModalOpen, is360Open, activeBnplTab, setSizeChartOpen, setConsultationOpen, setShareModalOpen, setStoreCheckOpen, setBnplModalOpen, setActiveBnplTab, setWaitlistOpen, setArModalOpen, setIs360Open, setSelectedSize }: PdpModalsProps) {
  const { showToast } = useFeedback();

  return (
    <>
      {/* Modals — each mounts only when its open flag is true. */}
      {sizeChartOpen && (
        <ProductSizingModal
          isOpen={sizeChartOpen}
          onClose={() => setSizeChartOpen(false)}
          product={product}
          sizeCharts={sizeCharts}
          onSelectSize={(sz) => setSelectedSize(sz)}
          showToast={showToast}
        />
      )}

      {consultationOpen && (
        <ProductConsultationModal
          isOpen={consultationOpen}
          onClose={() => setConsultationOpen(false)}
          product={product}
          storeName={storeSettings?.storeName || "Maison"}
          showToast={showToast}
        />
      )}

      {shareModalOpen && (
        <ProductShareModal
          isOpen={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          product={product}
          activeVariant={activeVariant}
          currency={currency}
          storeName={storeSettings?.storeName || "Maison"}
          showToast={showToast}
        />
      )}

      {storeCheckOpen && (
        <ProductStoreStockModal
          isOpen={storeCheckOpen}
          onClose={() => setStoreCheckOpen(false)}
          product={product}
          outlets={outlets}
          showToast={showToast}
        />
      )}
      
      {bnplModalOpen && (
        <ProductBnplModal
          isOpen={bnplModalOpen}
          onClose={() => setBnplModalOpen(false)}
          product={product}
          finalPrice={finalPriceWithAddons}
          currency={currency}
          activeTab={activeBnplTab}
          setActiveTab={setActiveBnplTab}
          storeName={storeName}
        />
      )}

      {waitlistOpen && (
        <ProductWaitlistModal
          isOpen={waitlistOpen}
          onClose={() => setWaitlistOpen(false)}
          product={product}
          activeColor={activeVariant.color}
          selectedSize={selectedSize}
          showToast={showToast}
          storeName={storeName}
        />
      )}

      {arModalOpen && (
        <ProductArModal
          isOpen={arModalOpen}
          onClose={() => setArModalOpen(false)}
          product={product}
          storeName={storeName}
        />
      )}

      {is360Open && (
        <Product360Viewer
          productId={product.id}
          isOpen={is360Open}
          onClose={() => setIs360Open(false)}
          productTitle={product.title}
          customFrames={product.threeSixtyFrames}
          storeName={storeName}
        />
      )}

      <AtelierAICurator product={product} allProducts={allProducts} showStickyBar={showStickyBar} activeVariant={activeVariant} />
    </>
  );
}
