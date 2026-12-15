// app/account/tabs/WalletTab.tsx
// This client component displays the user's store wallet information within the
// account dashboard. It shows the available balance, active reward banners
// (welcome bonus and cashback percentage), and explains how the wallet system
// works. The component is purely presentational - all data is passed in via
// props from the parent account page.

"use client";

import "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";

export interface WalletConfig {
  enabled: boolean;
  showBanners: boolean;
  cashbackPercent: number;
  welcomeBonusAmount: number;
}

export interface WalletTx {
  id: string;
  amount: number;
  type: "CREDIT" | "DEBIT" | string;
  reason: string;
  orderId?: string | null;
  date: string;
}

interface WalletTabProps {
  balance: number;
  currency: string;
  storeName: string;
  walletConfig: WalletConfig;
  userEmail: string;
  transactions?: WalletTx[];
}

export default function WalletTab({
  balance,
  currency,
  storeName,
  walletConfig,
  userEmail,
  transactions = [],
}: WalletTabProps) {
  const { t } = useTranslation();

  const rule2 = t(
    "account.wallet.rule2",
    "On the checkout page, toggle \"Apply {store} Wallet Credits\" to automatically deduct your credits from the payable total."
  ).replace("{store}", storeName);
  const rule2QuoteStart = rule2.indexOf("\"");
  const rule2QuoteEnd = rule2.lastIndexOf("\"");

  return (
    <div className="animate-fadein text-left font-sans">
      <h3 className="font-serif text-xl text-[var(--text)] mb-6 pb-3 border-b border-[var(--border)]">
        {t("account.wallet.walletTitle", "{store} Wallet & Ledger").replace("{store}", storeName)}
      </h3>

      {/* Main balance card with gradient background and call-to-action */}
      <div className="bg-gradient-to-br from-[var(--gold)]/20 via-[var(--card-bg)] to-[var(--bg)] border border-[var(--gold)]/35 rounded-3xl p-6 md:p-8 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-sm">
        <div className="space-y-1">
          <span className="text-[9px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block">
            {t("account.wallet.availableCredits", "Available Store Credits")}
          </span>
          <span className="font-serif text-4xl md:text-5xl font-bold text-[var(--text)]">
            {currency}{balance.toFixed(2)}
          </span>
          <p className="text-[10px] text-[var(--muted)] font-light pt-1">
            {t("account.wallet.creditsHint", "Use your credits at checkout to instantly deduct order payable amounts.")}
          </p>
        </div>

        <Link
          href="/shop"
          className="px-6 py-3 bg-[var(--gold)] text-black hover:bg-white text-[9px] font-bold uppercase tracking-widest rounded-xl transition-all shadow-md active:scale-95 shrink-0"
        >
          {t("account.wallet.redeem", "Redeem in Shop ➔")}
        </Link>
      </div>

      {/* Reward banners shown conditionally based on wallet configuration */}
      {walletConfig.showBanners && (
        <>
          {/* Welcome bonus banner displayed if the bonus amount is greater than zero */}
          {walletConfig.welcomeBonusAmount > 0 && (
            <div className="p-4 border border-[var(--gold)]/30 rounded-2xl bg-[var(--gold)]/5 flex items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-3 text-left">
                <div className="p-2.5 bg-[var(--gold)]/15 text-[var(--gold)] rounded-xl shrink-0 font-serif font-bold text-sm">
                  🎁
                </div>
                <div className="space-y-0.5">
                  <span className="text-[9px] uppercase tracking-widest text-[var(--gold)] font-bold block">
                    {t("account.wallet.welcomeTitle", "VIP Welcome Privilege Active")}
                  </span>
                  <h5 className="font-serif text-xs font-bold text-[var(--text)]">
                    {t("account.wallet.welcomeGift", "Automated Welcome Registration Gift ({amount})").replace("{amount}", `${currency}${walletConfig.welcomeBonusAmount}`)}
                  </h5>
                  <p className="text-[10px] text-[var(--muted)] font-light">
                    {t("account.wallet.welcomeHint", "New members automatically receive {amount} complimentary credit upon registration.").replace("{amount}", `${currency}${walletConfig.welcomeBonusAmount}`)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Cashback banner showing the percentage earned on completed orders */}
          {walletConfig.cashbackPercent > 0 && (
            <div className="p-4 border border-[var(--gold)]/30 rounded-2xl bg-[var(--gold)]/5 flex items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3 text-left">
                <div className="p-2.5 bg-[var(--gold)]/15 text-[var(--gold)] rounded-xl shrink-0 font-serif font-bold text-sm">
                  {walletConfig.cashbackPercent}%
                </div>
                <div className="space-y-0.5">
                  <span className="text-[9px] uppercase tracking-widest text-[var(--gold)] font-bold block">
                    {t("account.wallet.cashbackTitle", "Automated Patron Reward")}
                  </span>
                  <h5 className="font-serif text-xs font-bold text-[var(--text)]">
                    {t("account.wallet.cashbackHeading", "{percent}% Cashback on Every Completed Order").replace("{percent}", String(walletConfig.cashbackPercent))}
                  </h5>
                  <p className="text-[10px] text-[var(--muted)] font-light">
                    {t("account.wallet.cashbackHint", "Earn {percent}% wallet credits automatically as soon as your order is marked as delivered.").replace("{percent}", String(walletConfig.cashbackPercent))}
                  </p>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Recent wallet activity ledger, newest first. */}
      <div className="p-5 border border-[var(--border)] rounded-2xl bg-[var(--card-bg)] mb-6">
        <div className="flex items-center gap-2 text-[var(--gold)] font-bold text-xs uppercase tracking-wider pb-3 border-b border-[var(--border)]/50">
          <ShieldCheck size={16} />
          <span>{t("account.wallet.ledgerTitle", "Recent Wallet Activity")}</span>
        </div>

        {transactions.length > 0 ? (
          <ul className="divide-y divide-[var(--border)]/40">
            {transactions.map((tx) => (
              <li key={tx.id} className="flex justify-between items-center gap-3 py-2.5">
                <div className="min-w-0">
                  <span className="block text-[11px] text-[var(--text)] font-medium truncate">{tx.reason}</span>
                  <span className="block text-[9px] text-[var(--muted)] font-mono">{tx.date}</span>
                </div>
                <span className={`font-mono text-xs font-bold shrink-0 ${tx.type === "DEBIT" ? "text-red-500" : "text-green-600"}`}>
                  {tx.type === "DEBIT" ? "−" : "+"}
                  {currency}{Math.abs(tx.amount).toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[11px] text-[var(--muted)] font-light py-4 text-center">
            {t("account.wallet.ledgerEmpty", "No wallet activity yet — bonuses, cashback, refunds, and credit usage will appear here.")}
          </p>
        )}
      </div>

      {/* Rules and information section explaining how the wallet system works */}
      <div className="p-5 border border-[var(--border)] rounded-2xl bg-[var(--bg)]/30 space-y-3">
        <div className="flex items-center gap-2 text-[var(--gold)] font-bold text-xs uppercase tracking-wider">
          <ShieldCheck size={16} />
          <span>{t("account.wallet.rulesTitle", "How {store} Wallet Credits Work").replace("{store}", storeName)}</span>
        </div>
        <ul className="list-disc pl-5 text-[11px] text-[var(--muted)] font-light space-y-1.5 leading-relaxed">
          <li>{t("account.wallet.rule1", "Your wallet balance is linked directly to your registered email account ({email}).").replace("{email}", userEmail)}</li>
          <li>
            {rule2QuoteStart !== -1 && rule2QuoteEnd > rule2QuoteStart + 1 ? (
              <>
                {rule2.slice(0, rule2QuoteStart)}
                <strong>{rule2.slice(rule2QuoteStart, rule2QuoteEnd + 1)}</strong>
                {rule2.slice(rule2QuoteEnd + 1)}
              </>
            ) : (
              rule2
            )}
          </li>
          <li>{t("account.wallet.rule3", "Refunds, welcome registration bonuses, or cashback credits are added automatically to this wallet.")}</li>
        </ul>
      </div>
    </div>
  );
}
