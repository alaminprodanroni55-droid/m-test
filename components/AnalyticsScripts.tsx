// components/AnalyticsScripts.tsx
// This component loads and manages analytics and tracking scripts (Google Analytics 4,
// Meta Facebook Pixel, and Google Tag Manager) with lazy loading and idle callback
// scheduling to optimize Core Web Vitals (TBT). It fetches the tracking configuration
// from the store settings API and handles SPA route changes for page view tracking.

"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Script from "next/script";
import { setEcommerceEventsEnabled } from "@/lib/analytics";

export function AnalyticsScripts() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [config, setConfig] = useState({
    gaMeasurementId: "",
    fbPixelId: "",
    gtmContainerId: "",
    enableGa4: true,
    enableFbPixel: true,
    enableGtm: true,
  });

  // Fetch the analytics configuration from the settings API.
  // The request is scheduled with requestIdleCallback to avoid blocking
  // the main thread during the initial page load.
  useEffect(() => {
    const loadConfig = () => {
      fetch("/api/settings")
        .then((res) => res.json())
        .then((data) => {
          if (data) {
            setConfig({
              gaMeasurementId: data.gaMeasurementId || "",
              fbPixelId: data.fbPixelId || "",
              gtmContainerId: data.gtmContainerId || "",
              enableGa4: data.enableGa4 !== false,
              enableFbPixel: data.enableFbPixel !== false,
              enableGtm: data.enableGtm !== false,
            });
            setEcommerceEventsEnabled(data.enableEcommerceEvents !== false);
          }
        })
        .catch(() => {});
    };

    // Use requestIdleCallback when available, otherwise fall back to a timer.
    if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(loadConfig);
    } else {
      setTimeout(loadConfig, 1500);
    }
  }, []);

  // Track page views on route changes (SPA navigation) for all enabled services.
  useEffect(() => {
    if (!pathname || typeof window === "undefined") return;
    const fullUrl = `${pathname}${searchParams?.toString() ? `?${searchParams.toString()}` : ""}`;

    if (config.enableGa4 && config.gaMeasurementId && window.gtag) {
      window.gtag("config", config.gaMeasurementId, { page_path: fullUrl });
    }
    if (config.enableFbPixel && config.fbPixelId && window.fbq) {
      window.fbq("track", "PageView");
    }
    if (config.enableGtm && config.gtmContainerId && window.dataLayer) {
      window.dataLayer.push({ event: "page_view", page_path: fullUrl });
    }
  }, [pathname, searchParams, config]);

  return (
    <>
      {/* Google Analytics 4 (lazyOnload) */}
      {config.enableGa4 && config.gaMeasurementId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${config.gaMeasurementId}`}
            strategy="lazyOnload"
          />
          <Script id="ga4-init" strategy="lazyOnload">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${config.gaMeasurementId}', { send_page_view: false });
            `}
          </Script>
        </>
      )}

      {/* Meta Facebook Pixel (lazyOnload) */}
      {config.enableFbPixel && config.fbPixelId && (
        <Script id="fb-pixel-init" strategy="lazyOnload">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${config.fbPixelId}');
          `}
        </Script>
      )}

      {/* Google Tag Manager (lazyOnload) */}
      {config.enableGtm && config.gtmContainerId && (
        <Script id="gtm-init" strategy="lazyOnload">
          {`
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${config.gtmContainerId}');
          `}
        </Script>
      )}
    </>
  );
}
