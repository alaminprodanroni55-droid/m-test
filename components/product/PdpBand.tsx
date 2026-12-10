// components/product/PdpBand.tsx
// Product detail page band. The width logic and band rendering now live in
// the site-wide PageContainer so every page shares one container constant;
// this module keeps the PDP-specific import path stable.

export {
  PAGE_CONTAINER as PDP_CONTAINER,
  PageBand as PdpBand,
  PageBand as default,
} from "@/components/ui/PageContainer";
