// components/admin/CouponsTab.tsx
// This component provides the admin interface for managing promotional coupons.
// It includes a form to create or edit coupons (with discount type, value, and
// minimum subtotal), and a table listing all active coupons with edit and delete
// actions. The component is fully controlled via props and integrates with the
// ProductsContext for coupon management.

"use client";

import "react";
import { Tag } from "lucide-react";
import type { CouponsTabProps, AdminCoupon } from "@/types/admin";
import type { Coupon } from "@/context/ProductsContext";

import { confirmAction } from "@/lib/confirm";
import AdminEmptyState from "@/components/admin/AdminEmptyState";
export default function CouponsTab({
  editingCoupon,
  handleCreateCoupon,
  handleEditCouponClick,
  newCouponCode,
  newCouponValue,
  newDiscountType,
  newMinSubtotal,
  setEditingCoupon,
  setNewCouponCode,
  setNewCouponValue,
  setNewDiscountType,
  setNewMinSubtotal,
  showToast,
  coupons,
  deleteCoupon,
}: CouponsTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadein text-left">
      {/* Form panel for creating or editing a coupon */}
      <div className="lg:col-span-5 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 shadow-sm">
        <h3 className="font-serif text-lg text-[var(--text)] font-normal border-b border-[var(--border)] pb-3 mb-5">
          {editingCoupon ? `Edit Promo Code: ${editingCoupon.code}` : "Publish Promo Code"}
        </h3>

        <form onSubmit={handleCreateCoupon} className="flex flex-col gap-4 text-xs font-sans">
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Coupon Code (Alphanumeric)
            </label>
            <input
              type="text"
              required
              value={newCouponCode}
              onChange={(e) => setNewCouponCode(e.target.value)}
              placeholder="e.g., BLACKFRIDAY20"
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none uppercase"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                Discount Type
              </label>
              <select
                value={newDiscountType}
                onChange={(e) => setNewDiscountType(e.target.value as "percentage" | "flat")}
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none cursor-pointer"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat Surcharge ($)</option>
              </select>
            </div>
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                Discount Value
              </label>
              <input
                type="number"
                required
                value={newCouponValue}
                onChange={(e) => setNewCouponValue(e.target.value ? Number(e.target.value) : "")}
                placeholder="Value"
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
              Minimum Order Subtotal ($)
            </label>
            <input
              type="number"
              required
              value={newMinSubtotal}
              onChange={(e) => setNewMinSubtotal(e.target.value ? Number(e.target.value) : "")}
              placeholder="Min Cart Total to trigger"
              className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-3 py-2 text-[var(--text)] focus:outline-none"
            />
          </div>

          {/* Form actions: cancel/update when editing, or publish when creating */}
          {editingCoupon ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingCoupon(null);
                  setNewCouponCode("");
                  setNewCouponValue("");
                  setNewMinSubtotal("");
                }}
                className="w-1/2 py-2.5 border border-[var(--border)] text-[var(--text)] hover:text-white font-semibold uppercase tracking-widest rounded-lg mt-2 cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="w-1/2 py-2.5 bg-[var(--gold)] text-black font-semibold uppercase tracking-widest rounded-lg mt-2 hover:bg-white hover:text-black transition-colors cursor-pointer"
              >
                Update Coupon
              </button>
            </div>
          ) : (
            <button
              type="submit"
              className="w-full py-2.5 bg-[var(--gold)] text-black font-semibold uppercase tracking-widest rounded-lg mt-2 hover:bg-white hover:text-black transition-colors cursor-pointer"
            >
              Publish Coupon
            </button>
          )}
        </form>
      </div>

      {/* Coupon list table */}
      <div className="lg:col-span-7 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm">
        <div className="p-6 border-b border-[var(--border)]">
          <h3 className="font-serif text-lg text-[var(--text)] font-normal">Active Store Coupons</h3>
          <p className="text-xs text-[var(--muted)] mt-1">These codes can be applied in checkout page dynamically.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--gold)] uppercase tracking-widest font-semibold bg-[var(--bg)]/30">
                <th className="py-4 px-6">Promo Code</th>
                <th className="py-4 px-6 text-center">Value</th>
                <th className="py-4 px-6 text-center">Required Min Subtotal</th>
                <th className="py-4 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]/60 font-light">
              {coupons.length ? (
                coupons.map((coupon: AdminCoupon | Coupon) => (
                <tr key={coupon.id} className="hover:bg-[var(--border)]/10 transition-colors">
                  <td className="py-4 px-6 font-mono text-sm text-[var(--gold)] font-bold">{coupon.code}</td>
                  <td className="py-4 px-6 text-center">
                    {coupon.discountType === "percentage"
                      ? `${coupon.value}% Off`
                      : `$${coupon.value} Off`}
                  </td>
                  <td className="py-4 px-6 text-center font-serif font-medium">${coupon.minSubtotal}</td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-3.5">
                      <button
                        type="button"
                        onClick={() => handleEditCouponClick(coupon as AdminCoupon)}
                        className="text-[var(--gold)] hover:text-white font-bold cursor-pointer transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirmAction("Delete this promo code config?")) {
                            deleteCoupon(coupon.id);
                            showToast("Coupon deleted successfully.", "info");
                          }
                        }}
                        className="text-red-500 hover:text-red-700 font-bold cursor-pointer transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4}>
                    <AdminEmptyState
                      icon={Tag}
                      title="No coupons yet"
                      description="Create your first promo code on the left — it will go live on the checkout page instantly."
                      hint="Percentage or fixed-amount discounts, with an optional minimum subtotal."
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
