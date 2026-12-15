// app/account/tabs/AddressesTab.tsx
// This client-side component manages the user's address book within the account
// dashboard. It displays a list of saved shipping addresses, allows
// users to add new addresses via a modal form and edit existing ones, and
// supports deletion with a confirmation prompt. All CRUD operations are performed through API calls to
// the patron endpoint, and user feedback is provided via toast notifications
// and confirmation dialogs from the global FeedbackContext.

"use client";

import type { FormEvent } from "react";
import React, { useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";
import { useTranslation } from "@/context/LanguageContext";

export interface Address {
  id: string;
  type: "Shipping" | "Billing";
  name: string;
  street: string;
  city: string;
  postcode: string;
  phone: string;
}

interface AddressesTabProps {
  addresses: Address[];
  setAddresses: React.Dispatch<React.SetStateAction<Address[]>>;
}

export default function AddressesTab({ addresses, setAddresses }: AddressesTabProps) {
  const { showToast, showConfirm } = useFeedback();
  const { t } = useTranslation();

  // State for the add/edit address modal
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [newAddrType, setNewAddrType] = useState<"Shipping" | "Billing">("Shipping");
  const [newAddrName, setNewAddrName] = useState("");
  const [newAddrStreet, setNewAddrStreet] = useState("");
  const [newAddrCity, setNewAddrCity] = useState("");
  const [newAddrPostcode, setNewAddrPostcode] = useState("");
  const [newAddrPhone, setNewAddrPhone] = useState("");
  const [isSavingAddress, setIsSavingAddress] = useState(false);

  // Prepares the modal to edit an existing shipping address by pre-filling
  // the form fields with the address's current values.
  const openEditAddress = (addr: Address) => {
    setEditingAddressId(addr.id);
    setNewAddrType(addr.type);
    setNewAddrName(addr.name);
    setNewAddrStreet(addr.street);
    setNewAddrCity(addr.city);
    setNewAddrPostcode(addr.postcode);
    setNewAddrPhone(addr.phone);
    setIsAddressModalOpen(true);
  };

  // Closes the add/edit modal and resets the editing state and form fields.
  const closeAddressModal = () => {
    setIsAddressModalOpen(false);
    setEditingAddressId(null);
    setNewAddrType("Shipping");
    setNewAddrName("");
    setNewAddrStreet("");
    setNewAddrCity("");
    setNewAddrPostcode("");
    setNewAddrPhone("");
  };

  // Handles form submission for adding a new address. Validates required fields,
  // sends a POST request to the patron API, and updates the local address list
  // upon success. Closes the modal and resets form fields.
  const handleSaveNewAddress = async (e: FormEvent) => {
    e.preventDefault();
    if (!newAddrName || !newAddrStreet || !newAddrCity || !newAddrPostcode || !newAddrPhone) {
      showToast(t("account.addresses.fillAll", "Please fill out all address fields."), "error");
      return;
    }

    setIsSavingAddress(true);
    try {
      const response = await fetch("/api/patron", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingAddressId || undefined,
          type: newAddrType,
          name: newAddrName,
          street: newAddrStreet,
          city: newAddrCity,
          postcode: newAddrPostcode,
          phone: newAddrPhone,
        }),
      });

      if (response.ok) {
        const savedAddr: Address = await response.json();
        setAddresses((prev) =>
          editingAddressId
            ? prev.map((a) => (a.id === editingAddressId ? savedAddr : a))
            : [...prev, savedAddr]
        );
        showToast(
          editingAddressId
            ? t("account.addresses.updated", "Address updated successfully.")
            : t("account.addresses.saved", "New address added to your address book."),
          "success"
        );
        closeAddressModal();
      } else {
        showToast(t("account.addresses.saveFailed", "Failed to save address."), "error");
      }
    } catch (error) {
      console.error("Address save error:", error);
      showToast(t("account.addresses.connection", "Connection error."), "error");
    } finally {
      setIsSavingAddress(false);
    }
  };

  // Prompts the user with a confirmation dialog before deleting an address.
  // If confirmed, sends a DELETE request to remove the address by its ID.
  const deleteAddress = (id: string) => {
    showConfirm({
      title: t("account.addresses.deleteTitle", "Delete Address Confirmation"),
      message: t("account.addresses.deleteMessage", "Are you sure you want to permanently remove this address?"),
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/patron?addressId=${id}`, { method: "DELETE" });
          if (response.ok) {
            setAddresses((prev) => prev.filter((a) => a.id !== id));
        showToast(t("account.addresses.deleted", "Address deleted successfully."), "success");
          } else {
            showToast(t("account.addresses.deleteFailed", "Failed to delete address."), "error");
          }
        } catch (error) {
          console.error("Delete address error:", error);
          showToast(t("account.addresses.deleteFailed", "Failed to delete address."), "error");
        }
      },
    });
  };

  return (
    <div className="animate-fadein text-left">
      {/* Header with title and add button */}
      <div className="flex justify-between items-center mb-6 pb-3 border-b border-[var(--border)]">
        <h3 className="font-serif text-xl text-[var(--text)]">{t("account.addresses.heading", "Address Book")}</h3>
        <button
          type="button"
          onClick={() => setIsAddressModalOpen(true)}
          className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-black bg-[var(--gold)] font-bold px-4 py-2 rounded-lg cursor-pointer hover:bg-white transition-all active:scale-95"
        >
          <Plus size={12} /> {t("account.addresses.addNew", "Add New Address")}
        </button>
      </div>

      {/* Grid display of existing addresses */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {addresses.length > 0 ? (
          addresses.map((addr) => (
            <div
              key={addr.id}
              className="p-5 border border-[var(--border)] rounded-2xl flex flex-col gap-3 hover:border-[var(--gold)]/30 transition-colors"
            >
              <div className="flex justify-between items-center">
                <span className={`text-[9px] uppercase tracking-wider font-bold px-2.5 py-1 rounded-full ${addr.type === "Billing" ? "bg-amber-500/10 text-amber-500" : "bg-blue-500/10 text-blue-500"}`}>
                  {addr.type === "Billing"
                    ? t("account.addresses.billingOption", "Billing Address")
                    : t("account.addresses.shippingOption", "Shipping Address")}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditAddress(addr)}
                    className="text-[var(--muted)] hover:text-[var(--gold)] transition-colors cursor-pointer"
                    title={t("account.addresses.editAria", "Edit address")}
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteAddress(addr.id)}
                    className="text-[var(--muted)] hover:text-red-500 transition-colors cursor-pointer"
                    title={t("account.addresses.deleteAria", "Delete address")}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1 text-xs text-[var(--text)] font-light">
                <span className="font-semibold">{addr.name}</span>
                <span>{addr.street}</span>
                <span>
                  {addr.city}, {addr.postcode}
                </span>
                <span className="text-[var(--gold)]">{addr.phone}</span>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-2 text-center text-xs text-[var(--muted)] font-light py-6">
            {t("account.addresses.empty", "No saved addresses found in your book.")}
          </div>
        )}
      </div>

      {/* Modal for adding a new address */}
      {isAddressModalOpen && (
        <div
          onClick={closeAddressModal}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[300] flex items-center justify-center p-4 animate-fadein font-sans select-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl p-6 w-full max-w-md shadow-2xl relative text-left"
          >
            <button
              type="button"
              onClick={closeAddressModal}
              className="absolute top-4 right-4 text-[var(--muted)] hover:text-white cursor-pointer"
              aria-label={t("account.addresses.closeModal", "Close modal")}
            >
              <X size={16} />
            </button>

            <h3 className="font-serif text-lg font-semibold text-[var(--text)] mb-4">
              {editingAddressId
                ? t("account.addresses.editTitle", "Edit Address")
                : t("account.addresses.modalTitle", "Add New Address")}
            </h3>

            <form onSubmit={handleSaveNewAddress} className="space-y-3.5 text-xs font-sans">
              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                  {t("account.addresses.addressType", "Address Type")}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["Shipping", "Billing"] as const).map((typeOption) => (
                    <button
                      key={typeOption}
                      type="button"
                      onClick={() => setNewAddrType(typeOption)}
                      className={`px-3 py-2 rounded-xl text-[9px] font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                        newAddrType === typeOption
                          ? "border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--gold)]"
                          : "border-[var(--border)] text-[var(--muted)] hover:border-[var(--gold)]/40"
                      }`}
                    >
                      {typeOption === "Billing"
                        ? t("account.addresses.billingOption", "Billing Address")
                        : t("account.addresses.shippingOption", "Shipping Address")}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                  {t("account.addresses.recipient", "Recipient Name")}
                </label>
                <input
                  type="text"
                  required
                  value={newAddrName}
                  onChange={(e) => setNewAddrName(e.target.value)}
                  placeholder={t("account.addresses.recipientPlaceholder", "e.g. John Doe")}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                  {t("account.addresses.street", "Street Address")}
                </label>
                <input
                  type="text"
                  required
                  value={newAddrStreet}
                  onChange={(e) => setNewAddrStreet(e.target.value)}
                  placeholder={t("account.addresses.streetPlaceholder", "e.g. 123 Luxury Ave, Suite 10")}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                    {t("account.addresses.city", "City / Division")}
                  </label>
                  <input
                    type="text"
                    required
                    value={newAddrCity}
                    onChange={(e) => setNewAddrCity(e.target.value)}
                    placeholder={t("account.addresses.cityPlaceholder", "e.g. New York")}
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                    {t("account.addresses.postcode", "Postcode / Zip")}
                  </label>
                  <input
                    type="text"
                    required
                    value={newAddrPostcode}
                    onChange={(e) => setNewAddrPostcode(e.target.value)}
                    placeholder={t("account.addresses.postcodePlaceholder", "e.g. 10001")}
                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                  {t("account.addresses.phone", "Phone Number")}
                </label>
                <input
                  type="text"
                  required
                  value={newAddrPhone}
                  onChange={(e) => setNewAddrPhone(e.target.value)}
                  placeholder={t("account.addresses.phonePlaceholder", "e.g. +1 (555) 019-2834")}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text)] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSavingAddress}
                className="w-full py-3 bg-[var(--gold)] text-black font-bold uppercase tracking-widest text-[9px] rounded-xl hover:bg-white transition-colors cursor-pointer mt-2 disabled:opacity-50"
              >
                {isSavingAddress
                  ? t("account.addresses.saving", "Saving Address...")
                  : editingAddressId
                    ? t("account.addresses.updateToBook", "Update Address")
                    : t("account.addresses.saveToBook", "Save Address to Book")}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
