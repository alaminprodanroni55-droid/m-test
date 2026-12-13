// components/admin/WalletsTab.tsx
// This client component renders the administrative interface for managing
// VIP patron wallets and account directories. It displays a searchable table
// of all registered patrons with their email, account status, join date, and
// wallet balance. Actions include viewing a patron's full profile, adjusting
// wallet balance (add or deduct credits), toggling account status (suspend/activate),
// and permanently deleting a patron account.

"use client";

import { Search, Users } from "lucide-react";
import type { WalletsTabProps, PatronWallet } from "@/types/admin";
import { useProducts } from "@/context/ProductsContext";

import AdminEmptyState from "@/components/admin/AdminEmptyState";

export default function WalletsTab({
  deletePatron,
  filteredPatrons = [],
  handleCustomWalletAdjust,
  patronSearchQuery,
  setPatronSearchQuery,
  setSelectedPatron,
  togglePatronStatus,
}: WalletsTabProps) {
  const { storeSettings } = useProducts();
  const currency = storeSettings?.currencySymbol || "$";
  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-sm animate-fadein">
      {/* Header section */}
      <div className="p-6 border-b border-[var(--border)] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="font-serif text-lg text-[var(--text)] font-normal">
            VIP Patrons Wallet &amp; Directory Ledger
          </h3>
          <p className="text-xs text-[var(--muted)] mt-1">
            Issue store credits, inspect profiles, and manage access restrictions.
          </p>
        </div>
      </div>

      {/* Search and total count bar */}
      <div className="p-4 bg-[var(--bg)]/30 border-b border-[var(--border)]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-md">
          <input
            type="text"
            placeholder="Search patron by Name, Email, or ID..."
            value={patronSearchQuery}
            onChange={(e) => setPatronSearchQuery(e.target.value)}
            className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded px-3 py-2 pl-9 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-light"
          />
          <Search size={13} className="absolute left-3 top-3 text-[var(--muted)]" />
        </div>
        <span className="text-[10px] text-[var(--muted)] uppercase tracking-wider font-semibold select-none">
          {filteredPatrons?.length || 0} registered patrons
        </span>
      </div>

      {/* Patron table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] text-[var(--gold)] uppercase tracking-widest font-semibold bg-[var(--bg)]/30">
              <th className="py-4 px-6">Patron Registry</th>
              <th className="py-4 px-6 text-center">Security Status</th>
              <th className="py-4 px-6 text-center">Membership Since</th>
              <th className="py-4 px-6 text-center">Wallet Balance</th>
              <th className="py-4 px-6 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]/60 font-light">
            {filteredPatrons?.length ? (
              filteredPatrons.map((p: PatronWallet) => (
              <tr key={p.id} className="hover:bg-[var(--bg)]/10 transition-colors">
                {/* Patron name and email */}
                <td className="py-4 px-6">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-serif font-medium text-sm text-[var(--text)]">
                      {p.name}
                    </span>
                    <span className="text-[10px] text-[var(--muted)] font-mono">
                      {p.email}
                    </span>
                  </div>
                </td>
                {/* Account status badge */}
                <td className="py-4 px-6 text-center">
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[8px] uppercase font-bold tracking-widest ${
                      p.status === "Active"
                        ? "text-green-600 bg-green-500/10 border-green-500/20"
                        : "text-red-500 bg-red-500/10 border-red-500/20 animate-pulse"
                    }`}
                  >
                    {p.status}
                  </span>
                </td>
                {/* Join date */}
                <td className="py-4 px-6 text-center text-[var(--muted)]">
                  {p.joinedDate}
                </td>
                {/* Wallet balance */}
                <td className="py-4 px-6 text-center font-serif text-base font-semibold text-[var(--gold)]">
                  {currency}{Number(p.balance || 0).toFixed(2)}
                </td>
                {/* Action buttons: view profile, adjust balance, toggle status, delete */}
                <td className="py-4 px-6 text-right">
                  <div className="flex items-center justify-end gap-2 flex-wrap sm:flex-nowrap">
                    <button
                      type="button"
                      onClick={() => setSelectedPatron(p)}
                      className="px-2.5 py-1.5 border border-[var(--border)] text-[var(--text)] hover:border-[var(--gold)] text-[9px] uppercase tracking-wider rounded-md active:scale-90 transition-all cursor-pointer"
                    >
                      View Profile
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCustomWalletAdjust(p)}
                      className="px-2.5 py-1.5 border border-green-600/30 text-green-600 hover:bg-green-500/10 text-[9px] uppercase tracking-wider rounded-md active:scale-90 transition-all cursor-pointer"
                      title="Click to add/deduct custom balance"
                    >
                      ± Balance
                    </button>

                    <button
                      type="button"
                      onClick={() => togglePatronStatus(p.id, p.status)}
                      className={`px-2.5 py-1.5 border text-[9px] uppercase tracking-wider rounded-md active:scale-90 transition-all cursor-pointer ${
                        p.status === "Active"
                          ? "border-amber-500/30 text-amber-500 hover:bg-amber-500/10"
                          : "border-green-600/30 text-green-600 hover:bg-green-500/10"
                      }`}
                    >
                      {p.status === "Active" ? "Suspend" : "Activate"}
                    </button>

                    <button
                      type="button"
                      onClick={() => deletePatron(p.id, p.name)}
                      className="px-2.5 py-1.5 border border-red-500/30 text-red-500 hover:bg-red-500/10 text-[9px] uppercase tracking-wider rounded-md active:scale-90 transition-all cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5}>
                  <AdminEmptyState
                    icon={Users}
                    title={patronSearchQuery ? "No patrons match your search" : "No VIP patrons yet"}
                    description={
                      patronSearchQuery
                        ? `No registered patrons found for "${patronSearchQuery}". Try another name, email or ID.`
                        : "Once customers register and start shopping, their wallet ledger and profiles will appear here."
                    }
                    actionLabel={patronSearchQuery ? "Clear Search" : undefined}
                    onAction={patronSearchQuery ? () => setPatronSearchQuery("") : undefined}
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
