"use client";

import { useEffect, useState } from "react";

import type {
  StoreOutlet
} from "@/types/ecommerce";

export function useAdminOutlets() {

  // ----- Flagship outlets -----
  // Loaded eagerly because the product form (via ProductFormModal) also
  // references `outletsList` for per-outlet stock entry.
  const [outletsList, setOutletsList] = useState<StoreOutlet[]>([]);
  const [isLoadingOutlets, setIsLoadingOutlets] = useState(false);
  const [editingOutlet, setEditingOutlet] = useState<StoreOutlet | null>(null);

  const [outletName, setOutletName] = useState("");
  const [outletCity, setOutletCity] = useState("");
  const [outletAddress, setOutletAddress] = useState("");
  const [outletPhone, setOutletPhone] = useState("");
  // GPS fields start empty (the inputs are required) so a new outlet can
  // never silently inherit another city's coordinates.
  const [outletLat, setOutletLat] = useState<number | "">("");
  const [outletLng, setOutletLng] = useState<number | "">("");

  const fetchOutlets = async () => {
    setIsLoadingOutlets(true);
    try {
      const res = await fetch("/api/outlets");
      if (res.ok) {
        const data: StoreOutlet[] = await res.json();
        setOutletsList(data);
      }
    } catch {} finally {
      setIsLoadingOutlets(false);
    }
  };

  useEffect(() => {
    void fetchOutlets();
  }, []);

  return {
    outletsList,
    setOutletsList,
    isLoadingOutlets,
    setIsLoadingOutlets,
    editingOutlet,
    setEditingOutlet,
    outletName,
    setOutletName,
    outletCity,
    setOutletCity,
    outletAddress,
    setOutletAddress,
    outletPhone,
    setOutletPhone,
    outletLat,
    setOutletLat,
    outletLng,
    setOutletLng,
    fetchOutlets,
  };
}
