// components/SWRegister.tsx
// Registers the service worker for PWA (Progressive Web App) functionality.
// Enables offline support, background sync, and faster loading for repeat visits.

"use client";

import { useEffect } from "react";

export function SWRegister() {
  useEffect(() => {
    // Ensure the code runs only in the browser and service workers are supported.
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker
          .register("/sw.js")
          .then((reg) => {
            console.info("MAISON PWA Service Worker Registered:", reg.scope);
          })
          .catch((err) => {
            console.error("MAISON PWA SW Registration Failed:", err);
          });
      });
    }
  }, []);

  return null;
}
