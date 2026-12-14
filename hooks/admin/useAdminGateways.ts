"use client";

import type React from "react";
import { useEffect, useState } from "react";

import { useFeedback } from "@/context/FeedbackContext";

import type {
  AdminCustomGateway,
  AdminGatewayBlock
} from "@/types/admin";

export function useAdminGateways() {

  const { showToast, showConfirm } = useFeedback();

  // ----- Custom payment gateways -----
  const [customGateways, setCustomGateways] = useState<AdminCustomGateway[]>([]);
  const [newGwName, setNewGwName] = useState("");
  const [newGwAccount, setNewGwAccount] = useState("");
  const [newGwInstructions, setNewGwInstructions] = useState("");
  const [editingGateway, setEditingGateway] = useState<AdminCustomGateway | null>(null);
  const [gwBlocks, setGwBlocks] = useState<AdminGatewayBlock[]>([
    { type: "bullet", content: "", bullets: [""] }
  ]);

  const fetchCustomGateways = async () => {
    try {
      const res = await fetch("/api/custom-payment-methods");
      if (res.ok) {
        const data: AdminCustomGateway[] = await res.json();
        setCustomGateways(data);
      }
    } catch {}
  };

  useEffect(() => {
    void fetchCustomGateways();
  }, []);

  // Instructions are stored as a JSON string of GatewayBlock[] on newer rows
  // and as plain text on legacy rows — detect which format we're dealing with.
  const handleEditGatewayClick = (gw: AdminCustomGateway) => {
    setEditingGateway(gw);
    setNewGwName(gw.name);
    setNewGwAccount(gw.accountInfo);

    if (gw.instructions && gw.instructions.trim().startsWith("[")) {
      try {
        setGwBlocks(JSON.parse(gw.instructions));
        setNewGwInstructions("");
      } catch {
        setNewGwInstructions(gw.instructions);
        setGwBlocks([{ type: "paragraph", content: gw.instructions }]);
      }
    } else {
      setNewGwInstructions(gw.instructions || "");
      setGwBlocks([{ type: "paragraph", content: gw.instructions || "" }]);
    }
  };

  const resetGatewayForm = () => {
    setEditingGateway(null);
    setNewGwName("");
    setNewGwAccount("");
    setNewGwInstructions("");
    setGwBlocks([{ type: "bullet", content: "", bullets: [""] }]);
  };

  const handleCreateGateway = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newGwName.trim();
    const account = newGwAccount.trim();
    if (!name || !account) {
      showToast("Please complete gateway name and account details.", "error");
      return;
    }

    const duplicate = customGateways.some(
      (gw) => gw.id !== editingGateway?.id && gw.name.trim().toLowerCase() === name.toLowerCase()
    );
    if (duplicate) {
      showToast("A payment method with this name already exists.", "error");
      return;
    }

    // Prefer structured blocks when present; fall back to the plain textarea.
    const finalInstructions = gwBlocks.some(b => b.content || (b.bullets && b.bullets.length > 0))
      ? JSON.stringify(gwBlocks)
      : newGwInstructions;

    // Surfaces the server's error message on non-OK responses so a rejected
    // save can never look like a success.
    const reportSaveError = async (res: Response, fallback: string) => {
      const body = await res.json().catch(() => null);
      showToast(typeof body?.error === "string" ? body.error : fallback, "error");
    };

    try {
      if (editingGateway) {
        const res = await fetch("/api/custom-payment-methods", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingGateway.id,
            name,
            accountInfo: account,
            instructions: finalInstructions,
          }),
        });

        if (res.ok) {
          const updatedGw: AdminCustomGateway = await res.json();
          setCustomGateways(prev => prev.map(item => item.id === editingGateway.id ? updatedGw : item));
          showToast("Payment method updated in database.", "success");
          resetGatewayForm();
        } else {
          await reportSaveError(res, "Failed to update payment method.");
        }
      } else {
        const res = await fetch("/api/custom-payment-methods", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            accountInfo: account,
            instructions: finalInstructions,
            enabled: true,
          }),
        });

        if (res.ok) {
          const newGw: AdminCustomGateway = await res.json();
          setCustomGateways(prev => [...prev, newGw]);
          showToast("Custom payment method added to database.", "success");
          resetGatewayForm();
        } else {
          await reportSaveError(res, "Failed to add payment method.");
        }
      }
    } catch {
      showToast("Connection error while saving payment method.", "error");
    }
  };

  const toggleGatewayStatus = async (gw: AdminCustomGateway) => {
    try {
      const res = await fetch("/api/custom-payment-methods", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: gw.id, enabled: !gw.enabled }),
      });
      if (res.ok) {
        setCustomGateways(prev => prev.map(item => item.id === gw.id ? { ...item, enabled: !gw.enabled } : item));
        showToast("Gateway status updated.", "success");
      } else {
        const body = await res.json().catch(() => null);
        showToast(typeof body?.error === "string" ? body.error : "Failed to update gateway status.", "error");
      }
    } catch {
      showToast("Connection error while updating gateway status.", "error");
    }
  };

  // Deletion is permanent, so it always asks for confirmation first.
  const deleteGateway = (gw: AdminCustomGateway) => {
    showConfirm({
      title: "Delete payment method?",
      message: `"${gw.name}" will be permanently removed from checkout. This cannot be undone.`,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/custom-payment-methods?id=${gw.id}`, { method: "DELETE" });
          if (res.ok) {
            setCustomGateways(prev => prev.filter(item => item.id !== gw.id));
            showToast("Payment method removed.", "info");
          } else {
            const body = await res.json().catch(() => null);
            showToast(typeof body?.error === "string" ? body.error : "Failed to delete payment method.", "error");
          }
        } catch {
          showToast("Connection error while deleting payment method.", "error");
        }
      },
    });
  };

  // Uploads an image and writes its URL into the given block's content field.
  const handleGwDetailImageUpload = async (bIdx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast("File size exceeds 5MB limit.", "error");
      return;
    }

    showToast("Uploading QR Code image...", "info");
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const result = await res.json();
        setGwBlocks(prev => {
          const updated = [...prev];
          updated[bIdx].content = result.url;
          return updated;
        });
        showToast("QR Code image uploaded successfully!", "success");
      }
    } catch {
      showToast("Connection error.", "error");
    }
  };

  return {
    customGateways,
    setCustomGateways,
    newGwName,
    setNewGwName,
    newGwAccount,
    setNewGwAccount,
    newGwInstructions,
    setNewGwInstructions,
    editingGateway,
    setEditingGateway,
    gwBlocks,
    setGwBlocks,
    fetchCustomGateways,
    handleEditGatewayClick,
    resetGatewayForm,
    handleCreateGateway,
    toggleGatewayStatus,
    deleteGateway,
    handleGwDetailImageUpload,
    showToast,
  };
}
