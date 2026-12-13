"use client";

import { useMemo, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";
import { promptInput } from "@/lib/confirm";

import type {
  PatronWallet
} from "@/types/admin";

export function useAdminPatrons({ initialPatrons }: { initialPatrons: PatronWallet[] }) {

  const { showToast, showConfirm } = useFeedback();

  const [patrons, setPatrons] = useState<PatronWallet[]>(initialPatrons);

  // ----- Patrons: search & wallet management -----
  const [patronSearchQuery, setPatronSearchQuery] = useState("");
  const [selectedPatron, setSelectedPatron] = useState<PatronWallet | null>(null);

  const filteredPatrons = useMemo(() => {
    if (!patronSearchQuery.trim()) return patrons;
    const q = patronSearchQuery.toLowerCase().trim();
    return patrons.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q)
    );
  }, [patrons, patronSearchQuery]);

  // Quick manual adjustment via window.prompt — accepts +/- amounts.
  const handleCustomWalletAdjust = async (patron: PatronWallet) => {
    const input = promptInput(`Enter balance adjustment amount for ${patron.name} (e.g. 50 or -20):`, "50");
    if (input !== null) {
      const amount = parseFloat(input);
      if (!isNaN(amount) && amount !== 0) {
        await adjustWalletBalance(patron.id, amount);
      } else {
        showToast("Invalid dollar amount entered.", "error");
      }
    }
  };

  const adjustWalletBalance = async (patronId: string, amount: number) => {
    try {
      const response = await fetch("/api/admin/patrons", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: patronId, adjustment: amount }),
      });

      if (response.ok) {
        // The server clamps at zero and returns the persisted balance —
        // mirror that exact value so the UI can never diverge from the DB.
        const updated = await response.json().catch(() => null);
        setPatrons(prev => prev.map(p => p.id === patronId ? { ...p, balance: Number(updated?.balance ?? Math.max(0, p.balance + amount)) } : p));
        showToast(`Wallet balance adjusted by $${amount > 0 ? `+${amount}` : amount}`, "success");
      } else {
        const body = await response.json().catch(() => null);
        showToast(body?.error || "Failed to adjust wallet balance in database.", "error");
      }
    } catch {
      showToast("Something went wrong.", "error");
    }
  };

  const togglePatronStatus = async (patronId: string, currentStatus: "Active" | "Suspended") => {
    const nextStatus = currentStatus === "Active" ? "Suspended" : "Active";

    showConfirm({
      title: `${currentStatus === "Active" ? "Suspend" : "Reactivate"} Patron`,
      message: currentStatus === "Active" ? "Are you sure you want to suspend this patron?" : "Reactivate this patron account?",
      onConfirm: async () => {
        try {
          const response = await fetch("/api/admin/patrons", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: patronId, status: nextStatus }),
          });

          if (response.ok) {
            setPatrons(prev => prev.map(p => p.id === patronId ? { ...p, status: nextStatus } : p));
            showToast(`Patron account status set to ${nextStatus}`, "success");
          } else {
            const body = await response.json().catch(() => null);
            showToast(body?.error || "Failed to update status.", "error");
          }
        } catch {
          showToast("Failed to update status.", "error");
        }
      }
    });
  };

  const deletePatron = (patronId: string, name: string) => {
    showConfirm({
      title: "Delete Patron Account",
      message: `Are you sure you want to permanently remove ${name} from the database?`,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/admin/patrons?id=${patronId}`, { method: "DELETE" });
          if (res.ok) {
            setPatrons(prev => prev.filter(p => p.id !== patronId));
            showToast("Patron account deleted from database.", "success");
            if (selectedPatron?.id === patronId) setSelectedPatron(null);
          } else {
            const body = await res.json().catch(() => null);
            showToast(body?.error || "Failed to delete patron.", "error");
          }
        } catch {
          showToast("Failed to delete patron.", "error");
        }
      }
    });
  };

  return {
    patrons,
    setPatrons,
    patronSearchQuery,
    setPatronSearchQuery,
    selectedPatron,
    setSelectedPatron,
    filteredPatrons,
    handleCustomWalletAdjust,
    adjustWalletBalance,
    togglePatronStatus,
    deletePatron,
    showToast,
    showConfirm,
  };
}
